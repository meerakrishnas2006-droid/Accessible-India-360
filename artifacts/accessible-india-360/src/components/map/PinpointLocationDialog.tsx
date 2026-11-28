import { useEffect, useState } from "react";
import L from "leaflet";
import { MapContainer, Marker, TileLayer, useMapEvents } from "react-leaflet";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import "leaflet/dist/leaflet.css";

export interface Coordinates {
  latitude: number;
  longitude: number;
}

const indiaCenter: Coordinates = { latitude: 22.9734, longitude: 78.6569 };
const pinIcon = L.divIcon({
  className: "accessible-india-pin",
  html: '<span style="display:block;width:22px;height:22px;border:4px solid white;border-radius:50% 50% 50% 0;background:#dc2626;transform:rotate(-45deg);box-shadow:0 2px 8px #0006"></span>',
  iconSize: [22, 22],
  iconAnchor: [11, 20],
});

function MapClickHandler({ onPick }: { onPick: (coords: Coordinates) => void }) {
  useMapEvents({
    click(event) {
      onPick({
        latitude: event.latlng.lat,
        longitude: event.latlng.lng,
      });
    },
  });
  return null;
}

interface PinpointLocationDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  initialCoordinates?: Coordinates;
  onConfirm: (coordinates: Coordinates) => void;
}

export function PinpointLocationDialog({
  open,
  onOpenChange,
  initialCoordinates,
  onConfirm,
}: PinpointLocationDialogProps) {
  const [coordinates, setCoordinates] = useState(
    initialCoordinates ?? indiaCenter,
  );

  useEffect(() => {
    if (open && initialCoordinates) setCoordinates(initialCoordinates);
  }, [initialCoordinates, open]);

  const confirm = () => {
    onConfirm(coordinates);
    onOpenChange(false);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-3xl">
        <DialogHeader>
          <DialogTitle>Pinpoint the barrier location</DialogTitle>
          <DialogDescription>
            Tap the map or drag the pin to the exact entrance, path, or sidewalk.
          </DialogDescription>
        </DialogHeader>
        <div className="h-[55vh] min-h-[320px] overflow-hidden rounded-xl border">
          {open && (
            <MapContainer
              key={`${initialCoordinates?.latitude ?? "india"}-${initialCoordinates?.longitude ?? "center"}`}
              center={[
                initialCoordinates?.latitude ?? indiaCenter.latitude,
                initialCoordinates?.longitude ?? indiaCenter.longitude,
              ]}
              zoom={initialCoordinates ? 17 : 5}
              scrollWheelZoom
              className="h-full w-full"
              aria-label="Choose an exact location on OpenStreetMap"
            >
              <TileLayer
                attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap contributors</a>'
                url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
              />
              <MapClickHandler onPick={setCoordinates} />
              <Marker
                position={[coordinates.latitude, coordinates.longitude]}
                icon={pinIcon}
                draggable
                eventHandlers={{
                  dragend(event) {
                    const point = event.target.getLatLng();
                    setCoordinates({
                      latitude: point.lat,
                      longitude: point.lng,
                    });
                  },
                }}
              />
            </MapContainer>
          )}
        </div>
        <p className="text-sm text-muted-foreground">
          {coordinates.latitude.toFixed(6)}, {coordinates.longitude.toFixed(6)}
        </p>
        <DialogFooter>
          <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
            Cancel
          </Button>
          <Button type="button" onClick={confirm}>Use this pin</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
