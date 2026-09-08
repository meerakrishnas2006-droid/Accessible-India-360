import { useState } from "react";
import { useListPlaces, Place } from "@workspace/api-client-react";
import { Link } from "wouter";
import { Input } from "@/components/ui/input";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Skeleton } from "@/components/ui/skeleton";
import { Search, MapPin, Filter, AlertCircle, ChevronRight, Navigation2, CheckCircle, Flag } from "lucide-react";
import { useDebounce } from "@/hooks/use-debounce";
import { CanvasMap } from "@/components/map/CanvasMap";

export default function MapPage() {
  const [searchTerm, setSearchTerm] = useState("");
  const debouncedSearch = useDebounce(searchTerm, 400);
  const [selectedPlace, setSelectedPlace] = useState<Place | null>(null);

  const { data: places, isLoading, isError } = useListPlaces({
    q: debouncedSearch || undefined,
  });

  const getStatusIcon = (status: string) => {
    switch(status.toLowerCase()) {
      case 'accessible': return <CheckCircle className="h-4 w-4 text-green-600" />;
      case 'partial': return <AlertCircle className="h-4 w-4 text-primary" />;
      case 'inaccessible': return <Flag className="h-4 w-4 text-destructive" />;
      default: return <MapPin className="h-4 w-4 text-muted-foreground" />;
    }
  };

  const getStatusColor = (status: string) => {
    switch(status.toLowerCase()) {
      case 'accessible': return "border-green-600/30 bg-green-50 text-green-700 dark:bg-green-950 dark:text-green-400";
      case 'partial': return "border-primary/30 bg-primary/10 text-primary-foreground";
      case 'inaccessible': return "border-destructive/30 bg-destructive/10 text-destructive";
      default: return "border-border bg-muted text-muted-foreground";
    }
  };

  return (
    <div className="flex flex-col h-[calc(100vh-10rem)] md:h-[calc(100vh-8rem)] animate-in fade-in duration-500">
      <div className="flex flex-col md:flex-row gap-4 h-full">
        {/* Sidebar List */}
        <div className="w-full md:w-[350px] lg:w-[400px] flex flex-col gap-4 h-full shrink-0">
          <div className="space-y-4">
            <div>
              <h1 className="text-2xl font-display font-bold text-foreground">Explore Places</h1>
              <p className="text-sm text-muted-foreground">Find accessible locations nearby.</p>
            </div>
            
            <div className="flex gap-2">
              <div className="relative flex-1">
                <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                <Input
                  placeholder="Search places..."
                  className="pl-9 bg-white shadow-xs rounded-xl h-11"
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                />
              </div>
              <Button variant="outline" size="icon" className="shrink-0 h-11 w-11 rounded-xl bg-white shadow-xs">
                <Filter className="h-4 w-4" />
              </Button>
            </div>
          </div>

          <div className="flex-1 bg-white rounded-2xl border border-border shadow-sm overflow-hidden flex flex-col relative">
            <ScrollArea className="flex-1">
              <div className="p-3 space-y-3">
                {isError ? (
                  <div className="text-center p-6 text-destructive">
                    Failed to load places.
                  </div>
                ) : isLoading ? (
                  [1, 2, 3, 4].map((i) => (
                    <div key={i} className="p-3 flex gap-3 rounded-xl border border-border/50">
                      <Skeleton className="h-12 w-12 rounded-lg shrink-0" />
                      <div className="space-y-2 flex-1">
                        <Skeleton className="h-4 w-3/4" />
                        <Skeleton className="h-3 w-1/2" />
                      </div>
                    </div>
                  ))
                ) : places?.length === 0 ? (
                  <div className="text-center p-8 text-muted-foreground flex flex-col items-center gap-3">
                    <MapPin className="h-8 w-8 opacity-20" />
                    <p>No places found matching your search.</p>
                  </div>
                ) : (
                  places?.map((place) => (
                    <div 
                      key={place.id}
                      className={`group p-3 sm:p-4 flex gap-3 rounded-xl border transition-all cursor-pointer text-left
                        ${selectedPlace?.id === place.id 
                          ? 'bg-primary/5 border-primary/30 shadow-sm' 
                          : 'bg-white border-border/50 hover:border-primary/20 hover:shadow-xs'}`}
                      onClick={() => setSelectedPlace(place)}
                      onKeyDown={(e) => e.key === 'Enter' && setSelectedPlace(place)}
                      tabIndex={0}
                      role="button"
                    >
                      <div className={`mt-0.5 shrink-0 rounded-lg p-2 ${getStatusColor(place.status).split(' ')[1]}`}>
                        {getStatusIcon(place.status)}
                      </div>
                      
                      <div className="flex-1 min-w-0">
                        <div className="flex justify-between items-start gap-2">
                          <h3 className="font-semibold text-foreground truncate group-hover:text-primary transition-colors">
                            {place.name}
                          </h3>
                        </div>
                        <p className="text-xs text-muted-foreground truncate mb-2">{place.category} • {place.locality}</p>
                        
                        <div className="flex flex-wrap gap-1">
                          <Badge variant="outline" className="text-[10px] px-1.5 h-5 font-medium border-border">
                            {place.verificationLabel}
                          </Badge>
                          <Badge variant="outline" className={`text-[10px] px-1.5 h-5 font-medium ${getStatusColor(place.status)}`}>
                            {place.status}
                          </Badge>
                        </div>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </ScrollArea>
          </div>
        </div>

        {/* Map Area */}
        <div className="flex-1 rounded-2xl overflow-hidden relative min-h-[300px] md:min-h-0 bg-muted/20 border border-border shadow-sm flex flex-col">
          {isLoading ? (
            <Skeleton className="w-full h-full" />
          ) : (
            <CanvasMap 
              places={places || []} 
              selectedPlaceId={selectedPlace?.id}
              onSelectPlace={setSelectedPlace}
              className="w-full h-full border-0 rounded-none shadow-none"
            />
          )}

          {/* Place Detail Overlay */}
          {selectedPlace && (
            <div className="absolute bottom-4 left-4 right-4 sm:left-auto sm:w-[320px] bg-white rounded-xl shadow-lg border border-border p-4 animate-in slide-in-from-bottom-4 zoom-in-95 duration-200">
              <div className="flex justify-between items-start mb-2">
                <div>
                  <h3 className="font-display font-bold text-lg leading-tight">{selectedPlace.name}</h3>
                  <p className="text-xs text-muted-foreground">{selectedPlace.address}</p>
                </div>
                <Button variant="ghost" size="icon" className="h-8 w-8 -mr-2 -mt-2 text-muted-foreground hover:text-foreground" onClick={() => setSelectedPlace(null)}>
                  ✕
                </Button>
              </div>
              
              <div className="flex gap-2 my-3">
                <Badge variant="secondary" className="font-medium">
                  {selectedPlace.status}
                </Badge>
              </div>

              <div className="flex gap-2">
                <Link href={`/places/${selectedPlace.id}`} className="flex-1">
                  <Button className="w-full bg-primary hover:bg-primary/90 text-primary-foreground">
                    View Details
                  </Button>
                </Link>
                <Button variant="outline" size="icon" className="shrink-0" asChild>
                  <a href={`https://www.openstreetmap.org/?mlat=${selectedPlace.latitude}&mlon=${selectedPlace.longitude}#map=18/${selectedPlace.latitude}/${selectedPlace.longitude}`} target="_blank" rel="noreferrer" aria-label="View location on OpenStreetMap">
                    <Navigation2 className="h-4 w-4" />
                  </a>
                </Button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}