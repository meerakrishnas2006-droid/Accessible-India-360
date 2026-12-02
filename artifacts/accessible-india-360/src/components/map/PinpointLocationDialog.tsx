import { useEffect, useRef, useState } from "react";
import L from "leaflet";
import {
  MapContainer,
  Marker,
  TileLayer,
  useMap,
  useMapEvents,
} from "react-leaflet";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { useLanguage } from "@/lib/language";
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

function CenterMapOnLocation({ location }: { location: Coordinates | null }) {
  const map = useMap();

  useEffect(() => {
    if (location) {
      map.flyTo([location.latitude, location.longitude], 17, {
        duration: 0.7,
      });
    }
  }, [location, map]);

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
  const { t } = useLanguage();
  const [coordinates, setCoordinates] = useState(
    initialCoordinates ?? indiaCenter,
  );
  const [centerOn, setCenterOn] = useState<Coordinates | null>(null);
  const [locationStatus, setLocationStatus] = useState("");
  const userMovedPin = useRef(false);
  const translateRef = useRef(t);

  useEffect(() => {
    translateRef.current = t;
  }, [t]);

  useEffect(() => {
    if (!open) return;

    userMovedPin.current = false;
    setCenterOn(null);
    if (initialCoordinates) setCoordinates(initialCoordinates);
    setLocationStatus(translateRef.current("Requesting your current location…"));

    if (!navigator.geolocation) {
      setLocationStatus(
        translateRef.current("Location is unavailable in this browser. Tap the map or drag the pin."),
      );
      return;
    }

    let cancelled = false;
    navigator.geolocation.getCurrentPosition(
      ({ coords }) => {
        if (cancelled || userMovedPin.current) return;
        const location = {
          latitude: coords.latitude,
          longitude: coords.longitude,
        };
        if (
          location.latitude < 6.4 ||
          location.latitude > 35.7 ||
          location.longitude < 68.1 ||
          location.longitude > 97.4
        ) {
          setLocationStatus(
            translateRef.current("Your location is outside India. Tap the map or drag the pin to choose a location."),
          );
          return;
        }
        setCoordinates(location);
        setCenterOn(location);
        setLocationStatus(translateRef.current("Pin set to your current location."));
      },
      (error) => {
        if (cancelled || userMovedPin.current) return;
        setLocationStatus(
          error.code === error.PERMISSION_DENIED
            ? translateRef.current("Location access was denied. Tap the map or drag the pin to choose a location.")
            : translateRef.current("Could not find your location. Tap the map or drag the pin to choose a location."),
        );
      },
      { enableHighAccuracy: true, timeout: 12_000, maximumAge: 30_000 },
    );

    return () => {
      cancelled = true;
    };
  }, [initialCoordinates, open]);

  const chooseCoordinates = (point: Coordinates) => {
    userMovedPin.current = true;
    setLocationStatus("");
    setCoordinates(point);
  };

  const confirm = () => {
    onConfirm(coordinates);
    onOpenChange(false);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-3xl">
        <DialogHeader>
          <DialogTitle>{t("Pinpoint the barrier location")}</DialogTitle>
          <DialogDescription>
            {t("Tap the map or drag the pin to the exact entrance, path, or sidewalk.")}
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
              aria-label={t("Choose an exact location on OpenStreetMap")}
            >
              <TileLayer
                attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap contributors</a>'
                url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
              />
              <CenterMapOnLocation location={centerOn} />
              <MapClickHandler onPick={chooseCoordinates} />
              <Marker
                position={[coordinates.latitude, coordinates.longitude]}
                icon={pinIcon}
                draggable
                eventHandlers={{
                  dragend(event) {
                    const point = event.target.getLatLng();
                    chooseCoordinates({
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
        {locationStatus && (
          <p role="status" className="text-sm text-muted-foreground">
            {locationStatus}
          </p>
        )}
        <DialogFooter>
          <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
            {t("Cancel")}
          </Button>
          <Button type="button" onClick={confirm}>{t("Use this pin")}</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
