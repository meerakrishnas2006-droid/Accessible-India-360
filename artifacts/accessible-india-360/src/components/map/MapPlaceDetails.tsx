import { useState } from "react";
import { Link } from "wouter";
import { getGetPlaceQueryKey, useGetPlace, type Place } from "@workspace/api-client-react";
import { Camera, Navigation2, X } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";

function EvidencePhoto({ url, description }: { url: string; description: string }) {
  const [failed, setFailed] = useState(false);

  if (failed) {
    return <p className="rounded-lg bg-muted p-3 text-xs text-muted-foreground">Photo unavailable</p>;
  }

  return (
    <a href={url} target="_blank" rel="noreferrer" aria-label={`Open photo: ${description}`}>
      <img
        src={url}
        alt={description}
        loading="lazy"
        onError={() => setFailed(true)}
        className="h-32 w-full rounded-lg border object-cover"
      />
    </a>
  );
}

export function MapPlaceDetails({ place, onClose }: { place: Place; onClose: () => void }) {
  const { data: details, isLoading, isError, refetch } = useGetPlace(place.id, {
    query: { queryKey: getGetPlaceQueryKey(place.id), enabled: !!place.id, staleTime: 0 },
  });
  const current = details ?? place;
  const reports = details?.reports ?? [];
  const photos = reports.flatMap((report) =>
    (report.photoUrls ?? []).map((url) => ({
      url,
      description: `${report.barrier} at ${current.name}`,
      reportId: report.id,
    })),
  );

  return (
    <section
      aria-label={`Details for ${current.name}`}
      aria-live="polite"
      className="absolute bottom-4 left-4 right-4 z-[600] max-h-[85%] overflow-y-auto rounded-xl border border-border bg-white p-4 shadow-lg sm:left-auto sm:w-[360px]"
    >
      <div className="mb-2 flex items-start justify-between gap-2">
        <div className="min-w-0">
          <h2 className="font-display text-lg font-bold leading-tight">{current.name}</h2>
          <p className="mt-1 text-xs text-muted-foreground">{current.address}</p>
          <p className="text-xs text-muted-foreground">
            {[current.locality, current.city, current.state].filter(Boolean).join(", ")}
          </p>
        </div>
        <Button type="button" variant="ghost" size="icon" className="h-8 w-8 shrink-0" onClick={onClose} aria-label="Close place details">
          <X className="h-4 w-4" />
        </Button>
      </div>
      <div className="my-3 flex flex-wrap gap-2">
        <Badge variant="secondary">{current.status}</Badge>
        <Badge variant="outline">{current.verificationLabel}</Badge>
        {current.demo && <Badge variant="outline">Demo location</Badge>}
      </div>
      <p className="text-sm capitalize">{current.category}</p>
      {current.features && current.features.length > 0 && (
        <p className="mt-1 text-xs text-muted-foreground">{current.features.join(" · ")}</p>
      )}
      {isLoading ? (
        <p className="my-3 text-sm text-muted-foreground" role="status">Loading reports and photos…</p>
      ) : isError ? (
        <div className="my-3 text-sm">
          <p className="text-destructive">Could not load reports and photos.</p>
          <Button type="button" variant="link" className="h-auto px-0" onClick={() => void refetch()}>Try again</Button>
        </div>
      ) : (
        <div className="my-3 space-y-3">
          {photos.length > 0 ? (
            <div>
              <h3 className="mb-2 flex items-center gap-1 text-sm font-semibold">
                <Camera className="h-4 w-4" /> Report photos
              </h3>
              <div className="grid grid-cols-2 gap-2">
                {photos.map((photo, index) => (
                  <EvidencePhoto key={`${photo.reportId}-${index}-${photo.url}`} url={photo.url} description={photo.description} />
                ))}
              </div>
            </div>
          ) : (
            <p className="text-xs text-muted-foreground">No photos available for this place yet.</p>
          )}
          <h3 className="text-sm font-semibold">Reported barriers ({reports.length})</h3>
          {reports.length === 0 ? (
            <p className="text-xs text-muted-foreground">No barriers reported yet.</p>
          ) : reports.map((report) => (
            <article key={report.id} className="space-y-1 rounded-lg border p-3">
              <p className="text-sm font-semibold">{report.barrier}</p>
              <p className="text-xs text-muted-foreground">Reporter: {report.reporterName || "Name unavailable"}</p>
              <p className="whitespace-pre-wrap break-words text-xs text-muted-foreground">{report.description}</p>
              <p className="text-xs font-medium">{report.status} · {report.severity}</p>
            </article>
          ))}
        </div>
      )}
      <div className="flex gap-2">
        <Button asChild className="flex-1"><Link href={`/places/${current.id}`}>View Full Details</Link></Button>
        <Button variant="outline" size="icon" asChild>
          <a href={`https://www.openstreetmap.org/?mlat=${current.latitude}&mlon=${current.longitude}#map=18/${current.latitude}/${current.longitude}`} target="_blank" rel="noreferrer" aria-label="View location on OpenStreetMap">
            <Navigation2 className="h-4 w-4" />
          </a>
        </Button>
      </div>
    </section>
  );
}
