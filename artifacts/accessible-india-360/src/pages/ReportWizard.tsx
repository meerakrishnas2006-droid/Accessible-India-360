import { useEffect, useState } from "react";
import { Link, useLocation, useSearch } from "wouter";
import { useForm, Controller } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import * as z from "zod";
import {
  getListPlacesQueryKey,
  getGetPlaceQueryKey,
  getReverseGeocodeQueryKey,
  getSearchGeocodingQueryKey,
  useCreatePlace,
  useCreateReport,
  useCreateAccessibilityReport,
  useListPlaces,
  useReverseGeocode,
  useRequestUploadUrl,
  useSearchGeocoding,
  type GeocodingResult,
  type AccessibilityChecklist,
} from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle, CardDescription, CardFooter } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Checkbox } from "@/components/ui/checkbox";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { AlertCircle, ArrowLeft, ArrowRight, CheckCircle, Camera, Search, Loader2, MapPin, LocateFixed } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { useDebounce } from "@/hooks/use-debounce";
import {
  PinpointLocationDialog,
  type Coordinates,
} from "@/components/map/PinpointLocationDialog";
import {
  AccessibilityChecklistForm,
  type ChecklistAnswers,
} from "@/components/report/AccessibilityChecklistForm";
import { useLanguage } from "@/lib/language";

const checklistAnswerSchema = z.enum([
  "",
  "accessible",
  "partial",
  "inaccessible",
  "not-applicable",
]);
const formSchema = z.object({
  reportType: z.enum(["barrier", "accessibility"]),
  placeId: z.string().min(1, "Please select a location"),
  placeName: z.string(),
  category: z.string().optional(),
  barrier: z.string().optional(),
  description: z.string(),
  affectedGroups: z.array(z.string()),
  checklist: z.object({
    mobility: z.array(checklistAnswerSchema).length(3),
    visual: z.array(checklistAnswerSchema).length(3),
    hearing: z.array(checklistAnswerSchema).length(3),
    cognitive: z.array(checklistAnswerSchema).length(3),
    communication: z.array(checklistAnswerSchema).length(3),
  }),
  photoFile: z.any().optional(),
}).superRefine((data, context) => {
  const addIssue = (path: string, message: string) =>
    context.addIssue({ code: z.ZodIssueCode.custom, path: [path], message });

  if (data.placeId.startsWith("new-location:") && data.placeName.trim().length < 2) {
    addIssue("placeName", "Please enter the place name");
  }
  if (data.description.trim().length < 10) {
    addIssue("description", "Please provide at least 10 characters of detail");
  }
  if (data.reportType === "barrier") {
    if (!data.category) addIssue("category", "Please select a category");
    if ((data.barrier ?? "").trim().length < 3) addIssue("barrier", "Barrier title is required");
    if (!data.affectedGroups.length) addIssue("affectedGroups", "Select at least one affected group");
  } else {
    for (const [dimension, answers] of Object.entries(data.checklist)) {
      if (answers.some((answer) => !answer)) {
        addIssue("checklist", `Complete all ${dimension} checks`);
      } else if (answers.every((answer) => answer === "not-applicable")) {
        addIssue("checklist", `Choose at least one applicable ${dimension} check`);
      }
    }
  }
});

type FormData = z.infer<typeof formSchema>;

export default function ReportWizard() {
  const { t } = useLanguage();
  const [, setLocation] = useLocation();
  const searchStr = useSearch();
  const searchParams = new URLSearchParams(searchStr);
  
  const initialPlaceId = searchParams.get("placeId") || "";
  const initialPlaceName = searchParams.get("placeName") || "";
  
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const createPlace = useCreatePlace();
  const createReport = useCreateReport();
  const createAccessibilityReport = useCreateAccessibilityReport();
  const requestUploadUrl = useRequestUploadUrl();

  const [step, setStep] = useState(initialPlaceId ? 2 : 1);
  const [searchTerm, setSearchTerm] = useState(initialPlaceName);
  const debouncedSearch = useDebounce(searchTerm, 500);
  const [externalSearchTerm, setExternalSearchTerm] = useState("");
  const [newLocation, setNewLocation] = useState<GeocodingResult | null>(null);
  const [pinpointOpen, setPinpointOpen] = useState(false);
  const [reverseCoords, setReverseCoords] = useState<Coordinates | null>(null);

  const { data: searchResults, isLoading: searching } = useListPlaces(
    { q: debouncedSearch },
    {
      query: {
        enabled: step === 1 && debouncedSearch.trim().length > 2,
        queryKey: getListPlacesQueryKey({ q: debouncedSearch }),
      },
    }
  );
  const {
    data: geocodingResults,
    isLoading: geocoding,
    isError: geocodingError,
  } = useSearchGeocoding(
    { q: externalSearchTerm.trim() || "India" },
    {
      query: {
        enabled: step === 1 && externalSearchTerm.trim().length > 3,
        staleTime: 5 * 60 * 1000,
        queryKey: getSearchGeocodingQueryKey({
          q: externalSearchTerm.trim() || "India",
        }),
      },
    },
  );
  const { data: reverseResult, isLoading: reverseLoading } = useReverseGeocode(
    {
      latitude: reverseCoords?.latitude ?? 22.9734,
      longitude: reverseCoords?.longitude ?? 78.6569,
    },
    {
      query: {
        enabled: reverseCoords !== null,
        staleTime: 5 * 60 * 1000,
        queryKey: getReverseGeocodeQueryKey({
          latitude: reverseCoords?.latitude ?? 22.9734,
          longitude: reverseCoords?.longitude ?? 78.6569,
        }),
      },
    },
  );

  useEffect(() => {
    if (!reverseCoords || !reverseResult) return;
    setNewLocation((current) => {
      if (
        !current ||
        current.latitude !== reverseCoords.latitude ||
        current.longitude !== reverseCoords.longitude
      ) {
        return current;
      }
      return {
        ...current,
        address: reverseResult.address || current.address,
        locality: reverseResult.locality || current.locality,
        city: reverseResult.city || current.city,
        state: reverseResult.state || current.state,
      };
    });
  }, [reverseCoords, reverseResult]);

  const {
    control,
    register,
    handleSubmit,
    setValue,
    watch,
    formState: { errors, isValid, isSubmitting },
  } = useForm<FormData>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      reportType: "barrier",
      placeId: initialPlaceId,
      placeName: initialPlaceName,
      category: "",
      barrier: "",
      description: "",
      affectedGroups: [],
      checklist: {
        mobility: ["", "", ""],
        visual: ["", "", ""],
        hearing: ["", "", ""],
        cognitive: ["", "", ""],
        communication: ["", "", ""],
      },
    },
    mode: "onChange",
  });

  const placeName = watch("placeName");
  const affectedGroups = watch("affectedGroups");
  const photoFile = watch("photoFile");
  const currentCategory = watch("category");
  const reportType = watch("reportType");
  const checklist = watch("checklist") as ChecklistAnswers;

  const [uploading, setUploading] = useState(false);
  const [submittedId, setSubmittedId] = useState<string | null>(null);

  const selectCustomLocation = (
    coordinates: Coordinates,
    details?: Partial<GeocodingResult>,
  ) => {
    const location: GeocodingResult = {
      id: details?.id ?? `pin-${coordinates.latitude}-${coordinates.longitude}`,
      name: details?.name ?? "",
      address:
        details?.address ??
        `Near ${coordinates.latitude.toFixed(6)}, ${coordinates.longitude.toFixed(6)}`,
      locality: details?.locality ?? "",
      city: details?.city ?? "",
      state: details?.state ?? "",
      latitude: coordinates.latitude,
      longitude: coordinates.longitude,
    };
    setNewLocation(location);
    setReverseCoords(null);
    setValue("placeId", `new-location:${location.id}`, { shouldValidate: true });
    setValue("placeName", location.name, { shouldValidate: true });
  };

  const useCurrentLocation = () => {
    if (!navigator.geolocation) {
      toast({
        variant: "destructive",
        title: t("Location unavailable"),
        description: t("This browser does not support GPS location."),
      });
      return;
    }
    navigator.geolocation.getCurrentPosition(
      ({ coords }) => {
        const point = {
          latitude: coords.latitude,
          longitude: coords.longitude,
        };
        if (
          point.latitude < 6.4 ||
          point.latitude > 35.7 ||
          point.longitude < 68.1 ||
          point.longitude > 97.4
        ) {
          toast({
            variant: "destructive",
            title: t("Outside the supported area"),
            description: t("Namaku Chalikkam currently accepts locations in India."),
          });
          return;
        }
        selectCustomLocation(point);
        setReverseCoords(point);
      },
      (error) =>
        toast({
          variant: "destructive",
          title: t("Could not get your location"),
          description:
            error.code === error.PERMISSION_DENIED
              ? t("Allow location access in your browser, or use the map pin instead.")
              : t("Try again or use the map pin instead."),
        }),
      { enableHighAccuracy: true, timeout: 12_000, maximumAge: 30_000 },
    );
  };

  const selectMapPin = (point: Coordinates) => {
    if (
      point.latitude < 6.4 ||
      point.latitude > 35.7 ||
      point.longitude < 68.1 ||
      point.longitude > 97.4
    ) {
      toast({
        variant: "destructive",
        title: t("Choose a location in India"),
        description: t("This reporting map is currently limited to India."),
      });
      return;
    }
    selectCustomLocation(point);
    setReverseCoords(point);
  };

  const handleNext = () => setStep(s => Math.min(s + 1, 4));
  const handleBack = () => setStep(s => Math.max(s - 1, 1));

  const onSubmit = async (data: FormData) => {
    try {
      setUploading(true);
      let photoUrls: string[] = [];

      if (data.photoFile?.[0]) {
        const file = data.photoFile[0] as File;
        
        // 1. Request upload URL
        const { uploadURL, objectPath } = await requestUploadUrl.mutateAsync({
          data: {
            name: file.name,
            size: file.size,
            contentType: file.type
          }
        });

        // 2. Upload file directly to URL
        const uploadRes = await fetch(uploadURL, {
          method: "PUT",
          headers: { "Content-Type": file.type },
          body: file,
        });

        if (!uploadRes.ok) throw new Error("File upload failed");
        
        photoUrls = [`/api/storage${objectPath}`]; // Usually backend constructs this, but passing what backend expects.
      }

      let placeId = data.placeId;
      if (newLocation) {
        const createdPlace = await createPlace.mutateAsync({
          data: {
            name: data.placeName.trim() || newLocation.name,
            category: data.category || "public-space",
            address: newLocation.address || "Address not yet verified",
            locality: newLocation.locality,
            city: newLocation.city,
            state: newLocation.state,
            latitude: newLocation.latitude,
            longitude: newLocation.longitude,
          },
        });
        placeId = createdPlace.id;
        setValue("placeId", placeId, { shouldValidate: true });
        setNewLocation(null);
        await queryClient.invalidateQueries({
          queryKey: getListPlacesQueryKey(),
        });
      }

      // Barrier reports and positive-access assessments use separate APIs.
      const result = reportType === "accessibility"
        ? await createAccessibilityReport.mutateAsync({
            data: {
              placeId,
              placeName: data.placeName,
              checklist: data.checklist as AccessibilityChecklist,
              description: data.description,
              photoUrls: photoUrls.length > 0 ? photoUrls : undefined,
            },
          })
        : await createReport.mutateAsync({
            data: {
              placeId,
              placeName: data.placeName,
              category: data.category ?? "",
              barrier: data.barrier ?? "",
              description: data.description,
              affectedGroups: data.affectedGroups,
              photoUrls: photoUrls.length > 0 ? photoUrls : undefined,
            },
          });

      await queryClient.invalidateQueries({ queryKey: getGetPlaceQueryKey(placeId) });
      setSubmittedId(result.id);
      setStep(5); // Success step
      
    } catch (error) {
      toast({
        variant: "destructive",
        title: "Submission failed",
        description: error instanceof Error ? error.message : "An unexpected error occurred",
      });
    } finally {
      setUploading(false);
    }
  };

  const externalResults = (geocodingResults ?? []).filter(
    (result) =>
      !searchResults?.some(
        (place) =>
          place.name.trim().toLowerCase() === result.name.trim().toLowerCase() &&
          Math.abs((place.latitude ?? 0) - result.latitude) < 0.002 &&
          Math.abs((place.longitude ?? 0) - result.longitude) < 0.002,
      ),
  );

  const disabilityGroups = [
    "Wheelchair Users", 
    "Mobility Impaired (Crutches/Canes)", 
    "Visually Impaired", 
    "Blind", 
    "Deaf / Hard of Hearing", 
    "Neurodivergent", 
    "Elderly"
  ];

  if (step === 5) {
    return (
      <div className="max-w-2xl mx-auto w-full pt-10 pb-20 animate-in fade-in zoom-in-95 duration-500">
        <Card className="rounded-3xl border-none shadow-lg text-center overflow-hidden">
          <div className="bg-primary p-10 flex justify-center">
            <div className="bg-white p-4 rounded-full shadow-lg">
              <CheckCircle className="h-16 w-16 text-primary" />
            </div>
          </div>
          <CardContent className="pt-10 pb-8 px-6 space-y-4">
            <h2 className="text-3xl font-display font-bold">
              {reportType === "accessibility" ? t("Accessibility Report Submitted") : t("Report Submitted Successfully")}
            </h2>
            <p className="text-muted-foreground text-lg max-w-md mx-auto">
              {reportType === "accessibility"
                ? t("Thank you. Your checklist is awaiting community verification; place scores update after it is verified.")
                : t("Thank you for contributing to Namaku Chalikkam. Your report has been logged and is now in the community verification queue.")}
            </p>
            <div className="inline-flex items-center gap-2 bg-muted px-4 py-2 rounded-lg font-mono text-sm font-medium mt-4">
              {t("Report ID")}: {submittedId?.split('-')[0].toUpperCase()}
            </div>
          </CardContent>
          <CardFooter className="bg-muted/30 p-6 flex justify-center gap-4 border-t border-border">
            <Link href={`/places/${watch("placeId")}`}>
              <Button variant="outline" className="rounded-xl">{t("View Place")}</Button>
            </Link>
            <Link href="/">
              <Button className="rounded-xl bg-primary text-primary-foreground">{t("Return Home")}</Button>
            </Link>
          </CardFooter>
        </Card>
      </div>
    );
  }

  return (
    <div className="max-w-3xl mx-auto w-full pb-20 animate-in fade-in duration-300">
      <PinpointLocationDialog
        open={pinpointOpen}
        onOpenChange={setPinpointOpen}
        initialCoordinates={newLocation ?? undefined}
        onConfirm={selectMapPin}
      />
      <div className="mb-8">
        <h1 className="text-3xl font-display font-bold text-foreground">
          {reportType === "accessibility" ? t("Report Accessibility Features") : t("Report an Accessibility Barrier")}
        </h1>
        <p className="text-muted-foreground mt-2">
          {reportType === "accessibility"
            ? t("Record what is accessible, partly accessible, or not accessible at this place.")
            : t("Help document infrastructure issues so they can be addressed.")}
        </p>
        
        {/* Progress steps */}
        <div className="flex items-center justify-between mt-8 relative">
          <div className="absolute top-1/2 left-0 w-full h-1 bg-muted -translate-y-1/2 z-0 rounded-full">
            <div 
              className="h-full bg-primary rounded-full transition-all duration-500" 
              style={{ width: `${((step - 1) / 3) * 100}%` }}
            />
          </div>
          {[1, 2, 3, 4].map(i => (
            <div 
              key={i} 
              className={`relative z-10 flex items-center justify-center w-8 h-8 rounded-full font-bold text-sm transition-colors duration-300 ${
                step >= i ? 'bg-primary text-primary-foreground shadow-md' : 'bg-muted text-muted-foreground border-2 border-background'
              }`}
            >
              {step > i ? <CheckCircle className="h-5 w-5" /> : i}
            </div>
          ))}
        </div>
        <div className="flex justify-between mt-2 text-xs font-semibold text-muted-foreground px-1 uppercase tracking-wider">
          <span>{t("Location")}</span>
          <span>{t("Report type")}</span>
          <span>{reportType === "accessibility" ? t("Checklist") : t("Details")}</span>
          <span>{t("Photo")}</span>
        </div>
      </div>

      {/* Only the final button's explicit click submits. Native form submission
          must not run after React replaces Next with the final action. */}
      <form onSubmit={(event) => event.preventDefault()}>
        <Card className="rounded-3xl border-border shadow-md overflow-hidden">
          <CardHeader className="bg-muted/30 border-b border-border pb-6">
            <CardTitle className="font-display text-2xl">
              {step === 1 && t("Where is the barrier located?")}
              {step === 2 && t("What would you like to report?")}
              {step === 3 && (reportType === "accessibility" ? t("Accessibility checklist") : t("Who is affected & details"))}
              {step === 4 && t("Evidence & Final Review")}
            </CardTitle>
          </CardHeader>

          <CardContent className="p-6 sm:p-8 min-h-[350px]">
            {/* Step 1: Location */}
            {step === 1 && (
              <div className="space-y-6 animate-in slide-in-from-right-8 duration-300">
                <div className="space-y-3">
                  <Label htmlFor="search" className="text-base font-semibold">{t("Search for the place or address")}</Label>
                  <div className="relative">
                    <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-5 w-5 text-muted-foreground" />
                    <Input 
                      id="search"
                      placeholder={t("e.g. Central Station, Metro Mall...")}
                      className="pl-10 h-14 rounded-xl text-base shadow-xs"
                      value={searchTerm}
                       onChange={(e) => {
                         setSearchTerm(e.target.value);
                         setExternalSearchTerm("");
                         setNewLocation(null);
                         setReverseCoords(null);
                         setValue("placeId", "", { shouldValidate: true });
                         setValue("placeName", "", { shouldValidate: true });
                       }}
                      autoComplete="off"
                    />
                  </div>
                  {searchTerm.trim().length > 3 && (
                    <div className="flex justify-end">
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        disabled={geocoding}
                        onClick={() => setExternalSearchTerm(searchTerm.trim())}
                      >
                        {geocoding ? (
                          <><Loader2 className="mr-2 h-4 w-4 animate-spin" /> {t("Searching OpenStreetMap")}</>
                        ) : (
                          <><Search className="mr-2 h-4 w-4" /> {t("Search OpenStreetMap")}</>
                        )}
                      </Button>
                    </div>
                  )}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <Button
                      type="button"
                      variant="outline"
                      className="h-12 rounded-xl border-primary/30 bg-primary/5 font-semibold"
                      onClick={useCurrentLocation}
                    >
                      <LocateFixed className="mr-2 h-4 w-4" />
                      {t("Use My Current Location")}
                    </Button>
                    <Button
                      type="button"
                      variant="outline"
                      className="h-12 rounded-xl border-primary/30 bg-primary/5 font-semibold"
                      onClick={() => setPinpointOpen(true)}
                    >
                      <MapPin className="mr-2 h-4 w-4" />
                      {t("Pinpoint on Map")}
                    </Button>
                  </div>
                </div>

                <div className="space-y-3 mt-6">
                  {(searching || geocoding) ? (
                    <div className="flex justify-center p-8 text-muted-foreground">
                      <Loader2 className="h-6 w-6 animate-spin" />
                    </div>
                  ) : searchTerm.trim().length > 3 &&
                    (searchResults?.length ?? 0) === 0 &&
                    externalResults.length === 0 &&
                    externalSearchTerm === searchTerm.trim() ? (
                    <div className="text-center p-6 bg-muted/30 rounded-xl border border-dashed">
                      <p className="font-medium text-foreground">{t("No matching places found")}</p>
                      <p className="mt-1 text-sm text-muted-foreground">
                        {t("Use GPS or place a pin to report an unmarked location.")}
                      </p>
                      {geocodingError && (
                        <p className="mt-2 text-xs text-destructive">
                          OpenStreetMap search is unavailable right now.
                        </p>
                      )}
                    </div>
                  ) : searchTerm.trim().length <= 2 ? (
                    <div className="text-center p-8 text-muted-foreground border border-transparent">
                      {t("Search known places or type 4 characters to search OpenStreetMap.")}
                    </div>
                  ) : searchTerm.trim().length > 3 &&
                    (searchResults?.length ?? 0) === 0 &&
                    externalSearchTerm !== searchTerm.trim() ? (
                    <div className="text-center p-6 text-muted-foreground">
                      {t("No known places match yet. Search OpenStreetMap or use GPS or a map pin.")}
                    </div>
                  ) : null}

                  {(searchResults?.length ?? 0) > 0 && (
                    <div className="grid gap-3">
                      <Label className="text-sm font-semibold text-muted-foreground uppercase tracking-wider">{t("Known places")}</Label>
                      {searchResults?.map((place) => (
                        <button
                          type="button"
                          key={place.id}
                          className={`w-full p-4 rounded-xl border text-left cursor-pointer transition-all ${
                            watch("placeId") === place.id
                              ? "bg-primary/5 border-primary shadow-sm"
                              : "bg-white hover:border-primary/40 hover:bg-muted/50"
                          }`}
                          onClick={() => {
                            setNewLocation(null);
                            setReverseCoords(null);
                            setValue("placeId", place.id, { shouldValidate: true });
                            setValue("placeName", place.name, { shouldValidate: true });
                          }}
                        >
                          <span className="block font-bold text-foreground">{place.name}</span>
                          <span className="block text-sm text-muted-foreground truncate">{place.address}, {place.locality}</span>
                        </button>
                      ))}
                    </div>
                  )}

                  {externalResults.length > 0 && (
                    <div className="grid gap-3">
                      <Label className="text-sm font-semibold text-muted-foreground uppercase tracking-wider">{t("OpenStreetMap results")}</Label>
                      {externalResults.map((result) => (
                        <button
                          type="button"
                          key={result.id}
                          className={`w-full p-4 rounded-xl border text-left cursor-pointer transition-all ${
                            newLocation?.id === result.id
                              ? "bg-primary/5 border-primary shadow-sm"
                              : "bg-white hover:border-primary/40 hover:bg-muted/50"
                          }`}
                          onClick={() => {
                            setNewLocation(result);
                            setReverseCoords(null);
                            setValue("placeId", `new-location:${result.id}`, { shouldValidate: true });
                            setValue("placeName", result.name, { shouldValidate: true });
                          }}
                        >
                          <span className="block font-bold text-foreground">{result.name}</span>
                          <span className="block text-sm text-muted-foreground truncate">{result.address}</span>
                          <span className="mt-1 block text-xs text-muted-foreground">{[result.locality, result.city, result.state].filter(Boolean).join(", ")}</span>
                        </button>
                      ))}
                    </div>
                  )}

                  {newLocation && (
                    <div className="space-y-3 rounded-xl border border-primary/30 bg-primary/5 p-4">
                      <Label htmlFor="new-place-name" className="font-semibold">
                        {t("Name this place")}
                      </Label>
                      <Input
                        id="new-place-name"
                        value={placeName}
                        onChange={(event) => {
                          setValue("placeName", event.target.value, { shouldValidate: true });
                          setNewLocation((current) =>
                            current ? { ...current, name: event.target.value } : current,
                          );
                        }}
                        placeholder={t('Enter a place name, e.g. "Central Station"')}
                        maxLength={160}
                        className="h-12 rounded-xl bg-white"
                      />
                      {errors.placeName && (
                        <p className="text-sm text-destructive" role="alert">
                          {errors.placeName.message}
                        </p>
                      )}
                      <p className="text-xs text-muted-foreground">
                        {reverseLoading ? t("Looking up the nearby address…") : newLocation.address}
                      </p>
                    </div>
                  )}
                </div>
                {errors.placeId && <p className="text-destructive text-sm font-medium flex items-center mt-2"><AlertCircle className="h-4 w-4 mr-1" /> {errors.placeId.message}</p>}
              </div>
            )}

            {/* Step 2: Category & Title */}
            {step === 2 && (
              <div className="space-y-8 animate-in slide-in-from-right-8 duration-300">
                <div className="bg-primary/5 p-4 rounded-xl border border-primary/20 mb-6 flex items-center gap-3">
                  <div className="bg-primary p-2 rounded-full text-white">
                    <MapPin className="h-4 w-4" />
                  </div>
                  <div>
                    <div className="text-xs font-semibold text-primary uppercase tracking-wider">{t("Selected Location")}</div>
                    <div className="font-bold text-foreground">{placeName}</div>
                  </div>
                  <Button type="button" variant="ghost" size="sm" className="ml-auto" onClick={() => setStep(1)}>{t("Change")}</Button>
                </div>

                <div className="grid gap-3 sm:grid-cols-2">
                  <Button
                    type="button"
                    variant={reportType === "barrier" ? "default" : "outline"}
                    aria-pressed={reportType === "barrier"}
                    className="h-auto min-h-16 justify-start whitespace-normal text-left"
                    onClick={() => setValue("reportType", "barrier", { shouldDirty: true, shouldValidate: true })}
                  >
                    {t("Report a barrier")}
                  </Button>
                  <Button
                    type="button"
                    variant={reportType === "accessibility" ? "default" : "outline"}
                    aria-pressed={reportType === "accessibility"}
                    className="h-auto min-h-16 justify-start whitespace-normal text-left"
                    onClick={() => setValue("reportType", "accessibility", { shouldDirty: true, shouldValidate: true })}
                  >
                    {t("Report accessibility features")}
                  </Button>
                </div>

                {reportType === "barrier" ? (
                  <>
                    <div className="space-y-4">
                      <Label className="text-base font-semibold">{t("Category of Infrastructure")}</Label>
                      <Controller
                        control={control}
                        name="category"
                        render={({ field }) => (
                          <RadioGroup
                            onValueChange={field.onChange}
                            value={field.value}
                            className="grid grid-cols-1 gap-4 sm:grid-cols-2"
                          >
                            {[
                              { id: "entrance", label: "Entrance / Entrance Door" },
                              { id: "pathway", label: "Pathways / Sidewalks" },
                              { id: "washroom", label: "Restrooms / Washrooms" },
                              { id: "parking", label: "Parking" },
                              { id: "transit", label: "Public Transit Access" },
                              { id: "signage", label: "Signage / Wayfinding" },
                            ].map((cat) => (
                              <div key={cat.id}>
                                <RadioGroupItem value={cat.id} id={cat.id} className="peer sr-only" />
                                <Label
                                  htmlFor={cat.id}
                                  className="flex cursor-pointer items-center justify-between rounded-xl border-2 border-muted bg-white p-4 transition-all hover:bg-muted/50 peer-data-[state=checked]:border-primary peer-data-[state=checked]:bg-primary/5"
                                >
                              <span className="font-medium text-foreground">{t(cat.label)}</span>
                                </Label>
                              </div>
                            ))}
                          </RadioGroup>
                        )}
                      />
                      {errors.category && <p className="mt-1 flex items-center text-sm font-medium text-destructive"><AlertCircle className="mr-1 h-4 w-4" /> {errors.category.message}</p>}
                    </div>
                    <div className="space-y-3">
                      <Label htmlFor="barrier" className="text-base font-semibold">{t("Brief Title for the Barrier")}</Label>
                      <Input
                        id="barrier"
                        {...register("barrier")}
                        placeholder={t("e.g. No ramp at main entrance, Broken elevator...")}
                        className="h-12 rounded-xl text-base shadow-xs"
                      />
                      {errors.barrier && <p className="mt-1 flex items-center text-sm font-medium text-destructive"><AlertCircle className="mr-1 h-4 w-4" /> {errors.barrier.message}</p>}
                    </div>
                  </>
                ) : (
                  <p className="text-sm text-muted-foreground">
                    {t("Share what you observed across five access areas. The place scores update only after community verification.")}
                  </p>
                )}
              </div>
            )}

            {/* Step 3: Groups & Description */}
            {step === 3 && (
              <div className="space-y-8 animate-in slide-in-from-right-8 duration-300">
                {reportType === "accessibility" ? (
                  <>
                    <AccessibilityChecklistForm
                      answers={checklist}
                      onChange={(dimension, index, value) => {
                        const updated = {
                          ...checklist,
                          [dimension]: checklist[dimension].map((answer, itemIndex) =>
                            itemIndex === index ? value : answer,
                          ),
                        } as ChecklistAnswers;
                        setValue("checklist", updated, { shouldDirty: true, shouldValidate: true });
                      }}
                    />
                    {errors.checklist && (
                      <p className="text-sm font-medium text-destructive" role="alert">
                        {t(errors.checklist.message || "Complete each checklist area and mark at least one check applicable.")}
                      </p>
                    )}
                    <div className="space-y-3">
                      <Label htmlFor="description" className="text-base font-semibold">{t("Notes and evidence")}</Label>
                      <Textarea
                        id="description"
                        {...register("description")}
                        placeholder={t("Add details about what you checked and when.")}
                        className="min-h-[100px] rounded-xl text-base"
                      />
                      {errors.description && <p className="text-sm text-destructive">{errors.description.message}</p>}
                    </div>
                  </>
                ) : (
                  <>
                <div className="space-y-4">
                  <Label className="text-base font-semibold">{t("Who does this affect? (Select all that apply)")}</Label>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    {disabilityGroups.map((group) => (
                      <div key={group} className="flex flex-row items-start space-x-3 space-y-0 p-3 rounded-lg border bg-white hover:bg-muted/50 cursor-pointer">
                        <Checkbox 
                          id={`group-${group}`}
                          checked={affectedGroups.includes(group)}
                          onCheckedChange={(checked) => {
                            const current = [...affectedGroups];
                            if (checked) {
                              setValue("affectedGroups", [...current, group], { shouldValidate: true });
                            } else {
                              setValue("affectedGroups", current.filter(g => g !== group), { shouldValidate: true });
                            }
                          }}
                          className="mt-0.5"
                        />
                        <div className="space-y-1 leading-none">
                          <Label htmlFor={`group-${group}`} className="font-medium text-sm cursor-pointer">{t(group)}</Label>
                        </div>
                      </div>
                    ))}
                  </div>
                  {errors.affectedGroups && <p className="text-destructive text-sm font-medium flex items-center mt-1"><AlertCircle className="h-4 w-4 mr-1" /> {errors.affectedGroups.message}</p>}
                </div>

                <div className="space-y-3">
                  <Label htmlFor="description" className="text-base font-semibold flex justify-between">
                    {t("Detailed Description")}
                  </Label>
                  <Textarea 
                    id="description"
                    {...register("description")}
                    placeholder={t("Provide specific details. E.g. 'The ramp is too steep (approx 30 degrees) and lacks handrails. Wheelchair users cannot use it independently.'")}
                    className="min-h-[120px] rounded-xl text-base shadow-xs resize-none"
                  />
                  <p className="text-xs text-muted-foreground text-right">{watch("description")?.length || 0} chars (min 10)</p>
                  {errors.description && <p className="text-destructive text-sm font-medium flex items-center mt-1"><AlertCircle className="h-4 w-4 mr-1" /> {errors.description.message}</p>}
                </div>
                  </>
                )}
              </div>
            )}

            {/* Step 4: Evidence & Review */}
            {step === 4 && (
              <div className="space-y-8 animate-in slide-in-from-right-8 duration-300">
                <div className="space-y-4">
                  <Label className="text-base font-semibold">{t("Photographic Evidence (Highly Recommended)")}</Label>
                  <p className="text-sm text-muted-foreground mb-4">{t("Photos help verifiers understand the exact issue and severity.")}</p>
                  
                  <div className="flex items-center justify-center w-full">
                    <label htmlFor="dropzone-file" className="flex flex-col items-center justify-center w-full h-48 border-2 border-border border-dashed rounded-2xl cursor-pointer bg-muted/30 hover:bg-muted/60 transition-colors">
                      <div className="flex flex-col items-center justify-center pt-5 pb-6">
                        <Camera className="w-10 h-10 mb-3 text-muted-foreground" />
                        <p className="mb-2 text-sm text-foreground font-medium">
                          {photoFile?.[0] ? (photoFile[0] as File).name : <span className="font-semibold text-primary">{t("Click to upload image")}</span>}
                        </p>
                        <p className="text-xs text-muted-foreground">PNG, JPG up to 10MB</p>
                      </div>
                      <Input 
                        id="dropzone-file" 
                        type="file" 
                        accept="image/*"
                        className="hidden" 
                        {...register("photoFile")}
                      />
                    </label>
                  </div>
                </div>

                <div className="bg-muted p-5 rounded-2xl border border-border space-y-4 mt-6">
                  <h3 className="font-bold text-lg border-b pb-2">{t("Report Summary")}</h3>
                  <div className="grid grid-cols-2 gap-4 text-sm">
                    <div>
                      <span className="text-muted-foreground block mb-1">{t("Location")}</span>
                      <span className="font-semibold">{placeName}</span>
                    </div>
                    {reportType === "barrier" ? (
                      <>
                        <div>
                          <span className="text-muted-foreground block mb-1">{t("Category")}</span>
                          <span className="font-semibold capitalize">{currentCategory}</span>
                        </div>
                        <div className="col-span-2">
                          <span className="text-muted-foreground block mb-1">{t("Barrier")}</span>
                          <span className="font-semibold">{watch("barrier")}</span>
                        </div>
                      </>
                    ) : (
                      <div className="col-span-2">
                        <span className="text-muted-foreground block mb-1">{t("Verified reports update scores")}</span>
                        <span className="font-semibold">{t("Accessibility checklist · 5 areas")}</span>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            )}
          </CardContent>
          
          <CardFooter className="p-6 bg-muted/10 border-t border-border flex justify-between items-center">
            {step > 1 ? (
              <Button type="button" variant="outline" onClick={handleBack} disabled={isSubmitting || uploading} className="rounded-xl px-6 h-12">
                <ArrowLeft className="mr-2 h-4 w-4" /> {t("Back")}
              </Button>
            ) : (
              <div /> // Empty div for spacing
            )}
            
            {step < 4 ? (
              <Button 
                key="next-step"
                type="button" 
                onClick={handleNext} 
                className="rounded-xl px-8 h-12 bg-primary text-primary-foreground hover:bg-primary/90"
                disabled={
                  (step === 1 &&
                    (!watch("placeId") ||
                      (!!newLocation && (placeName ?? "").trim().length < 2))) ||
                  (step === 2 && reportType === "barrier" && (!watch("category") || (watch("barrier") ?? "").trim().length < 3)) ||
                  (step === 3 && (reportType === "barrier"
                    ? (watch("affectedGroups").length === 0 || watch("description").trim().length < 10)
                    : (Object.values(checklist).some((answers) => answers.some((answer) => !answer)) ||
                      Object.values(checklist).some((answers) => answers.every((answer) => answer === "not-applicable")) ||
                      watch("description").trim().length < 10)))
                }
              >
                {t("Next Step")} <ArrowRight className="ml-2 h-4 w-4" />
              </Button>
            ) : (
              <Button 
                key="submit-report"
                type="button"
                onClick={(event) => {
                  // Ignore the second click of a double-click on Next Step.
                  if (event.detail > 1 || step !== 4) return;
                  void handleSubmit(onSubmit)();
                }}
                className="rounded-xl px-8 h-12 bg-primary text-primary-foreground shadow-md hover:bg-primary/90 hover:shadow-lg transition-all"
                disabled={!isValid || isSubmitting || uploading}
              >
                {(isSubmitting || uploading) ? (
                  <><Loader2 className="mr-2 h-5 w-5 animate-spin" /> {t("Submitting...")}</>
                ) : (
                  <><CheckCircle className="mr-2 h-5 w-5" /> {t("Submit Report")}</>
                )}
              </Button>
            )}
          </CardFooter>
        </Card>
      </form>
    </div>
  );
}