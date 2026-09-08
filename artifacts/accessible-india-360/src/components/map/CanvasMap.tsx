import { useMemo, useState } from "react";
import { Place } from "@workspace/api-client-react";
import { cn } from "@/lib/utils";

interface CanvasMapProps {
  places: Place[];
  selectedPlaceId?: string;
  onSelectPlace?: (place: Place) => void;
  className?: string;
}

export function CanvasMap({ places, selectedPlaceId, onSelectPlace, className }: CanvasMapProps) {
  const [hoveredId, setHoveredId] = useState<string | null>(null);
  
  // Calculate bounding box
  const bounds = useMemo(() => {
    if (!places.length) return null;
    
    // Filter places that actually have coordinates
    const validPlaces = places.filter(p => p.latitude !== undefined && p.longitude !== undefined);
    if (!validPlaces.length) return null;
    
    const lats = validPlaces.map(p => p.latitude!);
    const lngs = validPlaces.map(p => p.longitude!);
    
    const minLat = Math.min(...lats);
    const maxLat = Math.max(...lats);
    const minLng = Math.min(...lngs);
    const maxLng = Math.max(...lngs);
    
    // Add 10% padding
    const latPadding = (maxLat - minLat) * 0.1 || 0.01;
    const lngPadding = (maxLng - minLng) * 0.1 || 0.01;
    
    return {
      minLat: minLat - latPadding,
      maxLat: maxLat + latPadding,
      minLng: minLng - lngPadding,
      maxLng: maxLng + lngPadding,
    };
  }, [places]);

  if (!bounds || places.length === 0) {
    return (
      <div className={cn("bg-muted/30 rounded-2xl flex items-center justify-center border border-dashed text-muted-foreground font-medium", className)}>
        No location data available to map.
      </div>
    );
  }

  // Map coordinates to SVG space (0-100%)
  const getPosition = (lat: number, lng: number) => {
    const latRange = bounds.maxLat - bounds.minLat;
    const lngRange = bounds.maxLng - bounds.minLng;
    
    // Invert Y axis because lat increases upwards, but SVG Y increases downwards
    const y = 100 - ((lat - bounds.minLat) / latRange) * 100;
    const x = ((lng - bounds.minLng) / lngRange) * 100;
    
    return { x, y };
  };

  return (
    <div className={cn("relative w-full h-full bg-muted/20 rounded-2xl overflow-hidden border border-border shadow-inner group", className)}>
      {/* Abstract Map Background Pattern */}
      <svg className="absolute inset-0 w-full h-full text-muted-foreground/5" xmlns="http://www.w3.org/2000/svg">
        <pattern id="grid" width="40" height="40" patternUnits="userSpaceOnUse">
          <path d="M 40 0 L 0 0 0 40" fill="none" stroke="currentColor" strokeWidth="1" />
        </pattern>
        <rect width="100%" height="100%" fill="url(#grid)" />
      </svg>
      
      {/* Places Pins */}
      {places.map((place) => {
        if (place.latitude === undefined || place.longitude === undefined) return null;
        
        const { x, y } = getPosition(place.latitude, place.longitude);
        const isSelected = place.id === selectedPlaceId;
        const isHovered = place.id === hoveredId;
        
        // Color coding based on status (simplified)
        let pinColor = "text-foreground";
        let bgColor = "bg-background";
        
        if (place.status === "accessible" || place.verificationLabel === "Verified") {
          pinColor = "text-green-600";
          bgColor = "bg-green-100";
        } else if (place.status === "inaccessible" || place.verificationLabel === "Needs Action") {
          pinColor = "text-destructive";
          bgColor = "bg-red-100";
        } else if (place.status === "partial") {
          pinColor = "text-primary";
          bgColor = "bg-primary/20";
        }

        return (
          <button
            key={place.id}
            className={cn(
              "absolute -translate-x-1/2 -translate-y-1/2 rounded-full transition-all duration-300 flex items-center justify-center outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2",
              isSelected ? "z-20 scale-125 shadow-lg shadow-black/10" : isHovered ? "z-10 scale-110 shadow-md" : "z-0 scale-100 shadow-sm"
            )}
            style={{ left: `${x}%`, top: `${y}%` }}
            onClick={() => onSelectPlace?.(place)}
            onMouseEnter={() => setHoveredId(place.id)}
            onMouseLeave={() => setHoveredId(null)}
            aria-label={`Select ${place.name}`}
          >
            <span className="relative flex h-8 w-8 items-center justify-center">
              {isSelected && (
                <span className={cn("animate-ping absolute inline-flex h-full w-full rounded-full opacity-50", bgColor)}></span>
              )}
              <span className={cn(
                "relative inline-flex rounded-full h-8 w-8 items-center justify-center border-2 border-white",
                isSelected ? pinColor + " " + bgColor : "bg-white text-muted-foreground border-border hover:bg-muted"
              )}>
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z" />
                  <circle cx="12" cy="10" r="3" />
                </svg>
              </span>
            </span>
            
            {/* Tooltip */}
            {(isHovered || isSelected) && (
              <div className="absolute top-full mt-2 left-1/2 -translate-x-1/2 bg-popover text-popover-foreground text-xs font-semibold px-2.5 py-1.5 rounded-lg shadow-md whitespace-nowrap pointer-events-none animate-in fade-in zoom-in-95 duration-200">
                {place.name}
                <div className="absolute -top-1 left-1/2 -translate-x-1/2 w-2 h-2 rotate-45 bg-popover"></div>
              </div>
            )}
          </button>
        );
      })}
    </div>
  );
}