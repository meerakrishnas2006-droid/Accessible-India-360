import { useState } from "react";
import { Link, useLocation, useSearch } from "wouter";
import { useForm, Controller } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import * as z from "zod";
import {
  getListPlacesQueryKey,
  useCreateReport,
  useListPlaces,
  useRequestUploadUrl,
} from "@workspace/api-client-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle, CardDescription, CardFooter } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Checkbox } from "@/components/ui/checkbox";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { AlertCircle, ArrowLeft, ArrowRight, CheckCircle, Camera, Search, Loader2, MapPin } from "lucide-react";
import { useToast } from "@/hooks/use-toast";

const formSchema = z.object({
  placeId: z.string().min(1, "Please select a location"),
  placeName: z.string(),
  category: z.string().min(1, "Please select a category"),
  barrier: z.string().min(3, "Barrier title is required"),
  description: z.string().min(10, "Please provide a detailed description (min 10 characters)"),
  affectedGroups: z.array(z.string()).min(1, "Select at least one affected group"),
  photoFile: z.any().optional(),
});

type FormData = z.infer<typeof formSchema>;

export default function ReportWizard() {
  const [, setLocation] = useLocation();
  const searchStr = useSearch();
  const searchParams = new URLSearchParams(searchStr);
  
  const initialPlaceId = searchParams.get("placeId") || "";
  const initialPlaceName = searchParams.get("placeName") || "";
  
  const { toast } = useToast();
  const createReport = useCreateReport();
  const requestUploadUrl = useRequestUploadUrl();

  const [step, setStep] = useState(initialPlaceId ? 2 : 1);
  const [searchTerm, setSearchTerm] = useState(initialPlaceName);
  
  const { data: searchResults, isLoading: searching } = useListPlaces(
    { q: searchTerm },
    {
      query: {
        enabled: step === 1 && searchTerm.length > 2,
        queryKey: getListPlacesQueryKey({ q: searchTerm }),
      },
    }
  );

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
      placeId: initialPlaceId,
      placeName: initialPlaceName,
      category: "",
      barrier: "",
      description: "",
      affectedGroups: [],
    },
    mode: "onChange",
  });

  const placeName = watch("placeName");
  const affectedGroups = watch("affectedGroups");
  const photoFile = watch("photoFile");
  const currentCategory = watch("category");

  const [uploading, setUploading] = useState(false);
  const [submittedId, setSubmittedId] = useState<string | null>(null);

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

      // 3. Submit report
      const result = await createReport.mutateAsync({
        data: {
          placeId: data.placeId,
          placeName: data.placeName,
          category: data.category,
          barrier: data.barrier,
          description: data.description,
          affectedGroups: data.affectedGroups,
          photoUrls: photoUrls.length > 0 ? photoUrls : undefined,
        }
      });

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
            <h2 className="text-3xl font-display font-bold">Report Submitted Successfully</h2>
            <p className="text-muted-foreground text-lg max-w-md mx-auto">
              Thank you for contributing to Accessible India 360. Your report has been logged and is now in the community verification queue.
            </p>
            <div className="inline-flex items-center gap-2 bg-muted px-4 py-2 rounded-lg font-mono text-sm font-medium mt-4">
              Report ID: {submittedId?.split('-')[0].toUpperCase()}
            </div>
          </CardContent>
          <CardFooter className="bg-muted/30 p-6 flex justify-center gap-4 border-t border-border">
            <Link href={`/places/${watch("placeId")}`}>
              <Button variant="outline" className="rounded-xl">View Place</Button>
            </Link>
            <Link href="/">
              <Button className="rounded-xl bg-primary text-primary-foreground">Return Home</Button>
            </Link>
          </CardFooter>
        </Card>
      </div>
    );
  }

  return (
    <div className="max-w-3xl mx-auto w-full pb-20 animate-in fade-in duration-300">
      <div className="mb-8">
        <h1 className="text-3xl font-display font-bold text-foreground">Report an Accessibility Barrier</h1>
        <p className="text-muted-foreground mt-2">Help document infrastructure issues so they can be addressed.</p>
        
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
          <span>Location</span>
          <span>Category</span>
          <span>Details</span>
          <span>Photo</span>
        </div>
      </div>

      <form onSubmit={handleSubmit(onSubmit)}>
        <Card className="rounded-3xl border-border shadow-md overflow-hidden">
          <CardHeader className="bg-muted/30 border-b border-border pb-6">
            <CardTitle className="font-display text-2xl">
              {step === 1 && "Where is the barrier located?"}
              {step === 2 && "What kind of barrier is it?"}
              {step === 3 && "Who is affected & details"}
              {step === 4 && "Evidence & Final Review"}
            </CardTitle>
          </CardHeader>

          <CardContent className="p-6 sm:p-8 min-h-[350px]">
            {/* Step 1: Location */}
            {step === 1 && (
              <div className="space-y-6 animate-in slide-in-from-right-8 duration-300">
                <div className="space-y-3">
                  <Label htmlFor="search" className="text-base font-semibold">Search for the place or address</Label>
                  <div className="relative">
                    <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-5 w-5 text-muted-foreground" />
                    <Input 
                      id="search"
                      placeholder="e.g. Central Station, Metro Mall..." 
                      className="pl-10 h-14 rounded-xl text-base shadow-xs"
                      value={searchTerm}
                      onChange={(e) => setSearchTerm(e.target.value)}
                      autoComplete="off"
                    />
                  </div>
                </div>

                <div className="space-y-3 mt-6">
                  {searching ? (
                    <div className="flex justify-center p-8 text-muted-foreground">
                      <Loader2 className="h-6 w-6 animate-spin" />
                    </div>
                  ) : searchResults && searchResults.length > 0 ? (
                    <div className="grid gap-3">
                      <Label className="text-sm font-semibold text-muted-foreground uppercase tracking-wider">Select a location:</Label>
                      {searchResults.map(place => (
                        <div 
                          key={place.id}
                          className={`p-4 rounded-xl border cursor-pointer transition-all ${
                            watch("placeId") === place.id 
                              ? "bg-primary/5 border-primary shadow-sm" 
                              : "bg-white hover:border-primary/40 hover:bg-muted/50"
                          }`}
                          onClick={() => {
                            setValue("placeId", place.id, { shouldValidate: true });
                            setValue("placeName", place.name);
                          }}
                        >
                          <h4 className="font-bold text-foreground">{place.name}</h4>
                          <p className="text-sm text-muted-foreground truncate">{place.address}, {place.locality}</p>
                        </div>
                      ))}
                    </div>
                  ) : searchTerm.length > 2 ? (
                    <div className="text-center p-8 bg-muted/30 rounded-xl border border-dashed">
                      <p className="text-muted-foreground">No places found matching "{searchTerm}"</p>
                    </div>
                  ) : (
                    <div className="text-center p-8 text-muted-foreground border border-transparent">
                      Type at least 3 characters to search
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
                    <div className="text-xs font-semibold text-primary uppercase tracking-wider">Selected Location</div>
                    <div className="font-bold text-foreground">{placeName}</div>
                  </div>
                  <Button type="button" variant="ghost" size="sm" className="ml-auto" onClick={() => setStep(1)}>Change</Button>
                </div>

                <div className="space-y-4">
                  <Label className="text-base font-semibold">Category of Infrastructure</Label>
                  <Controller
                    control={control}
                    name="category"
                    render={({ field }) => (
                      <RadioGroup 
                        onValueChange={field.onChange} 
                        value={field.value}
                        className="grid grid-cols-1 sm:grid-cols-2 gap-4"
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
                              className="flex items-center justify-between rounded-xl border-2 border-muted bg-white p-4 hover:bg-muted/50 peer-data-[state=checked]:border-primary peer-data-[state=checked]:bg-primary/5 cursor-pointer transition-all"
                            >
                              <span className="font-medium text-foreground">{cat.label}</span>
                            </Label>
                          </div>
                        ))}
                      </RadioGroup>
                    )}
                  />
                  {errors.category && <p className="text-destructive text-sm font-medium flex items-center mt-1"><AlertCircle className="h-4 w-4 mr-1" /> {errors.category.message}</p>}
                </div>

                <div className="space-y-3">
                  <Label htmlFor="barrier" className="text-base font-semibold">Brief Title for the Barrier</Label>
                  <Input 
                    id="barrier"
                    {...register("barrier")}
                    placeholder="e.g. No ramp at main entrance, Broken elevator..." 
                    className="h-12 rounded-xl text-base shadow-xs"
                  />
                  {errors.barrier && <p className="text-destructive text-sm font-medium flex items-center mt-1"><AlertCircle className="h-4 w-4 mr-1" /> {errors.barrier.message}</p>}
                </div>
              </div>
            )}

            {/* Step 3: Groups & Description */}
            {step === 3 && (
              <div className="space-y-8 animate-in slide-in-from-right-8 duration-300">
                <div className="space-y-4">
                  <Label className="text-base font-semibold">Who does this affect? (Select all that apply)</Label>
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
                          <Label htmlFor={`group-${group}`} className="font-medium text-sm cursor-pointer">{group}</Label>
                        </div>
                      </div>
                    ))}
                  </div>
                  {errors.affectedGroups && <p className="text-destructive text-sm font-medium flex items-center mt-1"><AlertCircle className="h-4 w-4 mr-1" /> {errors.affectedGroups.message}</p>}
                </div>

                <div className="space-y-3">
                  <Label htmlFor="description" className="text-base font-semibold flex justify-between">
                    Detailed Description
                  </Label>
                  <Textarea 
                    id="description"
                    {...register("description")}
                    placeholder="Provide specific details. E.g. 'The ramp is too steep (approx 30 degrees) and lacks handrails. Wheelchair users cannot use it independently.'" 
                    className="min-h-[120px] rounded-xl text-base shadow-xs resize-none"
                  />
                  <p className="text-xs text-muted-foreground text-right">{watch("description")?.length || 0} chars (min 10)</p>
                  {errors.description && <p className="text-destructive text-sm font-medium flex items-center mt-1"><AlertCircle className="h-4 w-4 mr-1" /> {errors.description.message}</p>}
                </div>
              </div>
            )}

            {/* Step 4: Evidence & Review */}
            {step === 4 && (
              <div className="space-y-8 animate-in slide-in-from-right-8 duration-300">
                <div className="space-y-4">
                  <Label className="text-base font-semibold">Photographic Evidence (Highly Recommended)</Label>
                  <p className="text-sm text-muted-foreground mb-4">Photos help verifiers understand the exact issue and severity.</p>
                  
                  <div className="flex items-center justify-center w-full">
                    <label htmlFor="dropzone-file" className="flex flex-col items-center justify-center w-full h-48 border-2 border-border border-dashed rounded-2xl cursor-pointer bg-muted/30 hover:bg-muted/60 transition-colors">
                      <div className="flex flex-col items-center justify-center pt-5 pb-6">
                        <Camera className="w-10 h-10 mb-3 text-muted-foreground" />
                        <p className="mb-2 text-sm text-foreground font-medium">
                          {photoFile?.[0] ? (photoFile[0] as File).name : <span className="font-semibold text-primary">Click to upload image</span>}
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
                  <h3 className="font-bold text-lg border-b pb-2">Report Summary</h3>
                  <div className="grid grid-cols-2 gap-4 text-sm">
                    <div>
                      <span className="text-muted-foreground block mb-1">Location</span>
                      <span className="font-semibold">{placeName}</span>
                    </div>
                    <div>
                      <span className="text-muted-foreground block mb-1">Category</span>
                      <span className="font-semibold capitalize">{currentCategory}</span>
                    </div>
                    <div className="col-span-2">
                      <span className="text-muted-foreground block mb-1">Barrier</span>
                      <span className="font-semibold">{watch("barrier")}</span>
                    </div>
                  </div>
                </div>
              </div>
            )}
          </CardContent>
          
          <CardFooter className="p-6 bg-muted/10 border-t border-border flex justify-between items-center">
            {step > 1 ? (
              <Button type="button" variant="outline" onClick={handleBack} disabled={isSubmitting || uploading} className="rounded-xl px-6 h-12">
                <ArrowLeft className="mr-2 h-4 w-4" /> Back
              </Button>
            ) : (
              <div /> // Empty div for spacing
            )}
            
            {step < 4 ? (
              <Button 
                type="button" 
                onClick={handleNext} 
                className="rounded-xl px-8 h-12 bg-primary text-primary-foreground hover:bg-primary/90"
                disabled={
                  (step === 1 && !watch("placeId")) || 
                  (step === 2 && (!watch("category") || watch("barrier").length < 3)) ||
                  (step === 3 && (watch("affectedGroups").length === 0 || watch("description").length < 10))
                }
              >
                Next Step <ArrowRight className="ml-2 h-4 w-4" />
              </Button>
            ) : (
              <Button 
                type="submit" 
                className="rounded-xl px-8 h-12 bg-primary text-primary-foreground shadow-md hover:bg-primary/90 hover:shadow-lg transition-all"
                disabled={!isValid || isSubmitting || uploading}
              >
                {(isSubmitting || uploading) ? (
                  <><Loader2 className="mr-2 h-5 w-5 animate-spin" /> Submitting...</>
                ) : (
                  <><CheckCircle className="mr-2 h-5 w-5" /> Submit Report</>
                )}
              </Button>
            )}
          </CardFooter>
        </Card>
      </form>
    </div>
  );
}