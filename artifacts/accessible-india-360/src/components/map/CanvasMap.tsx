import { useEffect, useMemo } from "react";
import { MapContainer, TileLayer, CircleMarker, Tooltip, useMap } from "react-leaflet";
import type { LatLngBoundsExpression } from "leaflet";
import type { Place } from "@workspace/api-client-react";
import { cn } from "@/lib/utils";
import "leaflet/dist/leaflet.css";

interface CanvasMapProps {
  places: Place[];
  selectedPlaceId?: string;
  onSelectPlace?: (place: Place) => void;
  className?: string;
}

function statusColor(status: string) {
  switch (status.toLowerCase()) {
    case "accessible":
      return "#15803d";
    case "partial":
      return "#f97316";
    case "barrier reported":
    case "inaccessible":
      return "#dc2626";
    default:
      return "#1e3a6d";
  }
}

function MapViewport({
  bounds,
  selectedPlace,
}: {
  bounds: LatLngBoundsExpression | null;
  selectedPlace?: Place;
}) {
  const map = useMap();

  useEffect(() => {
    if (selectedPlace?.latitude != null && selectedPlace.longitude != null) {
      map.flyTo([selectedPlace.latitude, selectedPlace.longitude], 16, {
        duration: 0.7,
      });
      return;
    }

    if (bounds) {
      map.fitBounds(bounds, { padding: [36, 36], maxZoom: 14 });
    }
  }, [bounds, map, selectedPlace]);

  return null;
}

export function CanvasMap({
  places,
  selectedPlaceId,
  onSelectPlace,
  className,
}: CanvasMapProps) {
  const validPlaces = useMemo(
    () =>
      places.filter(
        (place) => place.latitude != null && place.longitude != null,
      ),
    [places],
  );

  const bounds = useMemo<LatLngBoundsExpression | null>(() => {
    if (!validPlaces.length) return null;
    return validPlaces.map((place) => [place.latitude!, place.longitude!]);
  }, [validPlaces]);

  const selectedPlace = validPlaces.find(
    (place) => place.id === selectedPlaceId,
  );

  if (!bounds) {
    return (
      <div
        className={cn(
          "flex items-center justify-center rounded-2xl border border-dashed bg-muted/30 font-medium text-muted-foreground",
          className,
        )}
      >
        No location data available to map.
      </div>
    );
  }

  return (
    <div className={cn("relative overflow-hidden", className)}>
      <MapContainer
        bounds={bounds}
        scrollWheelZoom
        className="h-full w-full"
        aria-label="Interactive OpenStreetMap showing accessibility locations"
      >
        <TileLayer
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap contributors</a>'
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
        />
        <MapViewport bounds={bounds} selectedPlace={selectedPlace} />

        {validPlaces.map((place) => {
          const selected = place.id === selectedPlaceId;
          const color = statusColor(place.status);

          return (
            <CircleMarker
              key={place.id}
              center={[place.latitude!, place.longitude!]}
              radius={selected ? 12 : 9}
              pathOptions={{
                color: "#ffffff",
                weight: selected ? 4 : 3,
                fillColor: color,
                fillOpacity: 1,
              }}
              eventHandlers={{
                click: () => onSelectPlace?.(place),
              }}
            >
              <Tooltip
                direction="top"
                offset={[0, -10]}
                opacity={1}
                permanent={selected}
              >
                <strong>{place.name}</strong>
                <br />
                <span>{place.status}</span>
              </Tooltip>
            </CircleMarker>
          );
        })}
      </MapContainer>

      <div className="pointer-events-none absolute left-3 top-3 z-[500] rounded-lg border border-border/70 bg-background/95 px-3 py-2 text-xs font-medium shadow-sm backdrop-blur">
        <span className="mr-2 inline-block h-2.5 w-2.5 rounded-full bg-green-700" />
        Accessible
        <span className="ml-3 mr-2 inline-block h-2.5 w-2.5 rounded-full bg-orange-500" />
        Partial
        <span className="ml-3 mr-2 inline-block h-2.5 w-2.5 rounded-full bg-red-600" />
        Barrier
      </div>
    </div>
  );
}