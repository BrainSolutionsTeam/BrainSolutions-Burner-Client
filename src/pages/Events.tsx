import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "@/hooks/useAuth";
import { useUserRole } from "@/hooks/useUserRole";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { useToast } from "@/hooks/use-toast";
import {
  Calendar,
  MapPin,
  Flame,
  Plus,
  Search,
  Filter,
  ArrowLeft,
  LayoutGrid,
  List,
  Trash2,
} from "lucide-react";
import { Skeleton } from "@/components/ui/skeleton";
import { MultiSelect } from "@/components/ui/multi-select";
import { Checkbox } from "@/components/ui/checkbox";
import { format } from "date-fns";
import EventsService from "@/hooks/services/useEvents";
import CountriesService from "@/hooks/services/useCountries";
import AdminLookupsService from "@/hooks/services/useAdminLookups";

interface Event {
  id: string;
  name: string;
  type: "burn" | "burner_cafe" | "workshop" | "els" | "meetup" | "other";
  year: number;
  start_date: string | null;
  end_date: string | null;
  country: string | null;
  city: string | null;
  address: string | null;
  official_burn: boolean;
  status: "planned" | "past" | "cancelled";
  website_url: string | null;
  region_id: string | null;
}

const Events = () => {
  const { user } = useAuth();
  const { isSuperAdmin, isRegionAdmin } = useUserRole();
  const navigate = useNavigate();
  const { toast } = useToast();

  const [events, setEvents] = useState<Event[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState("");
  const [viewMode, setViewMode] = useState<"card" | "list">("card");
  const [selectedEvents, setSelectedEvents] = useState<Set<string>>(new Set());
  const [isDeleting, setIsDeleting] = useState(false);
  const [filterTypes, setFilterTypes] = useState<string[]>([]);
  const [filterYears, setFilterYears] = useState<string[]>([]);
  const [filterStatuses, setFilterStatuses] = useState<string[]>([]);
  const [filterCountries, setFilterCountries] = useState<string[]>([]);
  const [allCountries, setAllCountries] = useState<string[]>([]);
  const [years, setYears] = useState<number[]>([]);
  const [eventTypes, setEventTypes] = useState<string[]>([]);
  const [eventStatuses, setEventStatuses] = useState<string[]>([]);

  // --- React Query hooks for data ---
  const {
    data: eventsData = [],
    isLoading: isEventsLoading,
    isError: isEventsError,
    error: eventsError,
    refetch: refetchEvents,
  } = EventsService.useEvents();

  const { data: countriesData = [], isLoading: isCountriesLoading } =
    CountriesService.useCountries?.() ?? { data: [], isLoading: false };

  const { data: lookupsData = [], isLoading: isLookupsLoading } =
    AdminLookupsService.useAdminLookups?.() ?? { data: [], isLoading: false };

  // Update local states when hook data changes
  useEffect(() => {
    setLoading(isEventsLoading || isCountriesLoading || isLookupsLoading);
  }, [isEventsLoading, isCountriesLoading, isLookupsLoading]);

  useEffect(() => {
    // Set allCountries from countriesData
    if (countriesData && Array.isArray(countriesData)) {
      setAllCountries(
        countriesData
          .filter((c: any) => c.active !== false)
          .map((c: any) => c.name)
          .sort((a: string, b: string) => a.localeCompare(b))
      );
    }
  }, [countriesData]);

  useEffect(() => {
    // Set eventTypes and eventStatuses from lookupsData
    if (lookupsData && Array.isArray(lookupsData)) {
      setEventTypes(
        lookupsData
          .filter((l: any) => l.type === "event_type" && l.active !== false)
          .map((l: any) => l.value)
      );
      setEventStatuses(
        lookupsData
          .filter((l: any) => l.type === "event_status" && l.active !== false)
          .map((l: any) => l.value)
      );
    }
  }, [lookupsData]);

  useEffect(() => {
    // Set events and years from eventsData
    if (Array.isArray(eventsData)) {
      setEvents(eventsData as Event[]);
      // Extract unique years for filters
      const uniqueYears = [
        ...new Set(
          eventsData.map((e: any) => e.year).filter(Boolean) as number[]
        ),
      ].sort((a, b) => b - a);
      setYears(uniqueYears);
    }
  }, [eventsData]);

  useEffect(() => {
    // Show error toast if events loading fails
    if (isEventsError && eventsError) {
      toast({
        title: "Error loading events",
        description:
          (eventsError as any).message || "An error occurred loading events.",
        variant: "destructive",
      });
    }
  }, [isEventsError, eventsError, toast]);

  const filteredEvents = events.filter((event) => {
    const matchesSearch =
      event.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      event.city?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      event.country?.toLowerCase().includes(searchTerm.toLowerCase());

    const matchesType =
      filterTypes.length === 0 || filterTypes.includes(event.type);
    const matchesYear =
      filterYears.length === 0 || filterYears.includes(event.year.toString());
    const matchesStatus =
      filterStatuses.length === 0 || filterStatuses.includes(event.status);
    const matchesCountry =
      filterCountries.length === 0 ||
      filterCountries.includes(event.country || "");

    return (
      matchesSearch &&
      matchesType &&
      matchesYear &&
      matchesStatus &&
      matchesCountry
    );
  });

  const formatDate = (dateStr: string | null) => {
    if (!dateStr) return "TBA";
    return format(new Date(dateStr), "dd/MM/yyyy");
  };

  const getTypeLabel = (type: string) => {
    return type.charAt(0).toUpperCase() + type.slice(1).replace(/_/g, " ");
  };

  const getTypeColor = (type: string) => {
    const colors: Record<string, string> = {
      burn: "bg-orange-500/10 text-orange-500 border-orange-500/20",
      burner_cafe: "bg-purple-500/10 text-purple-500 border-purple-500/20",
      workshop: "bg-blue-500/10 text-blue-500 border-blue-500/20",
      els: "bg-green-500/10 text-green-500 border-green-500/20",
      meetup: "bg-yellow-500/10 text-yellow-500 border-yellow-500/20",
      other: "bg-gray-500/10 text-gray-500 border-gray-500/20",
    };
    return colors[type] || colors.other;
  };

  const handleSelectEvent = (eventId: string) => {
    const newSelected = new Set(selectedEvents);
    if (newSelected.has(eventId)) {
      newSelected.delete(eventId);
    } else {
      newSelected.add(eventId);
    }
    setSelectedEvents(newSelected);
  };

  const handleSelectAll = () => {
    if (selectedEvents.size === filteredEvents.length) {
      setSelectedEvents(new Set());
    } else {
      setSelectedEvents(new Set(filteredEvents.map((e) => e.id)));
    }
  };

  // Use EventsService.useDeleteEvent for deletion
  const deleteEventMutation = EventsService.useDeleteEvent?.();

  const handleBulkDelete = async () => {
    if (!isSuperAdmin || selectedEvents.size === 0) return;

    if (
      !confirm(
        `Are you sure you want to delete ${selectedEvents.size} event(s)?`
      )
    )
      return;

    setIsDeleting(true);
    try {
      // Delete each selected event one by one
      for (const id of selectedEvents) {
        await deleteEventMutation.mutateAsync(id);
      }
      toast({
        title: "Success",
        description: `Deleted ${selectedEvents.size} event(s)`,
      });
      setSelectedEvents(new Set());
      await refetchEvents();
    } catch (error: any) {
      toast({
        title: "Error deleting events",
        description: error.message,
        variant: "destructive",
      });
    } finally {
      setIsDeleting(false);
    }
  };

  return (
    <div
      className="min-h-screen"
      style={{ background: "var(--gradient-subtle)" }}
    >
      <header className="border-b bg-card/50 backdrop-blur-sm sticky top-0 z-50">
        <div className="container mx-auto flex h-16 items-center justify-between px-4">
          <div className="flex items-center gap-4">
            <Button variant="ghost" size="sm" onClick={() => navigate("/")}>
              <ArrowLeft className="h-4 w-4 mr-2" />
              Back
            </Button>
            <div className="flex items-center gap-2">
              <Flame className="h-6 w-6 text-primary" />
              <h1 className="text-xl font-bold">Events</h1>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <Button onClick={() => navigate("/events/map")} variant="outline">
              <MapPin className="h-4 w-4 mr-2" />
              Map View
            </Button>
            {(isSuperAdmin || isRegionAdmin) && (
              <Button onClick={() => navigate("/events/new")}>
                <Plus className="h-4 w-4 mr-2" />
                Add Event
              </Button>
            )}
          </div>
        </div>
      </header>

      <main className="container mx-auto p-6 space-y-6">
        {/* Search and Filters */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Search className="h-5 w-5" />
              Search & Filter
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input
                placeholder="Search events by name, city, or country..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="pl-10"
              />
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
              <div className="space-y-2">
                <label className="text-sm font-medium">Event Type</label>
                <MultiSelect
                  options={eventTypes}
                  selected={filterTypes}
                  onChange={setFilterTypes}
                  placeholder="All types"
                  formatLabel={getTypeLabel}
                />
              </div>

              <div className="space-y-2">
                <label className="text-sm font-medium">Year</label>
                <MultiSelect
                  options={years.map((y) => y.toString())}
                  selected={filterYears}
                  onChange={setFilterYears}
                  placeholder="All years"
                />
              </div>

              <div className="space-y-2">
                <label className="text-sm font-medium">Status</label>
                <MultiSelect
                  options={eventStatuses}
                  selected={filterStatuses}
                  onChange={setFilterStatuses}
                  placeholder="All statuses"
                  formatLabel={(status) =>
                    status.charAt(0).toUpperCase() + status.slice(1)
                  }
                />
              </div>

              <div className="space-y-2">
                <label className="text-sm font-medium">Country</label>
                <MultiSelect
                  options={allCountries}
                  selected={filterCountries}
                  onChange={setFilterCountries}
                  placeholder="All countries"
                />
              </div>
            </div>

            <div className="flex items-center justify-between">
              <div className="text-sm text-muted-foreground">
                <p>
                  Showing {filteredEvents.length} of {events.length} events
                  {selectedEvents.size > 0 &&
                    ` • ${selectedEvents.size} selected`}
                </p>
              </div>
              <div className="flex items-center gap-2">
                {isSuperAdmin && selectedEvents.size > 0 && (
                  <Button
                    variant="destructive"
                    size="sm"
                    onClick={handleBulkDelete}
                    disabled={isDeleting}
                  >
                    <Trash2 className="h-4 w-4 mr-2" />
                    Delete ({selectedEvents.size})
                  </Button>
                )}
                <div className="flex gap-1">
                  <Button
                    variant={viewMode === "card" ? "default" : "outline"}
                    size="icon"
                    onClick={() => setViewMode("card")}
                  >
                    <LayoutGrid className="h-4 w-4" />
                  </Button>
                  <Button
                    variant={viewMode === "list" ? "default" : "outline"}
                    size="icon"
                    onClick={() => setViewMode("list")}
                  >
                    <List className="h-4 w-4" />
                  </Button>
                </div>
                {(filterTypes.length > 0 ||
                  filterYears.length > 0 ||
                  filterStatuses.length > 0 ||
                  filterCountries.length > 0 ||
                  searchTerm) && (
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => {
                      setFilterTypes([]);
                      setFilterYears([]);
                      setFilterStatuses([]);
                      setFilterCountries([]);
                      setSearchTerm("");
                    }}
                  >
                    Clear Filters
                  </Button>
                )}
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Events Grid */}
        {loading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {[1, 2, 3, 4, 5, 6].map((i) => (
              <Card key={i}>
                <CardHeader>
                  <Skeleton className="h-6 w-3/4" />
                  <Skeleton className="h-4 w-1/2" />
                </CardHeader>
                <CardContent>
                  <Skeleton className="h-20 w-full" />
                </CardContent>
              </Card>
            ))}
          </div>
        ) : filteredEvents.length === 0 ? (
          <Card>
            <CardContent className="py-12 text-center">
              <Calendar className="h-12 w-12 mx-auto mb-4 text-muted-foreground" />
              <h3 className="text-lg font-semibold mb-2">No events found</h3>
              <p className="text-muted-foreground mb-4">
                {searchTerm || filterTypes.length > 0 || filterYears.length > 0
                  ? "Try adjusting your search or filters"
                  : "Be the first to add an event"}
              </p>
              {(isSuperAdmin || isRegionAdmin) && (
                <Button onClick={() => navigate("/events/new")}>
                  <Plus className="h-4 w-4 mr-2" />
                  Add Event
                </Button>
              )}
            </CardContent>
          </Card>
        ) : viewMode === "card" ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
            {filteredEvents.map((event) => (
              <Card
                key={event.id}
                className="hover:shadow-lg transition-shadow relative m-1"
              >
                {isSuperAdmin && (
                  <div
                    className="absolute top-4 left-4 z-10"
                    onClick={(e) => e.stopPropagation()}
                  >
                    <Checkbox
                      checked={selectedEvents.has(event.id)}
                      onCheckedChange={() => handleSelectEvent(event.id)}
                    />
                  </div>
                )}
                <div
                  className="cursor-pointer"
                  onClick={() => navigate(`/events/${event.id}`)}
                >
                  <CardHeader className={isSuperAdmin ? "pl-12" : ""}>
                    <div className="flex items-start justify-between gap-2">
                      <CardTitle className="text-lg line-clamp-2">
                        {event.name}
                      </CardTitle>
                      {event.official_burn && (
                        <Badge
                          variant="outline"
                          className="bg-orange-500/10 text-orange-500 border-orange-500/20 shrink-0"
                        >
                          Official
                        </Badge>
                      )}
                    </div>
                    <div className="flex items-center gap-2 flex-wrap">
                      <Badge
                        variant="outline"
                        className={getTypeColor(event.type)}
                      >
                        {getTypeLabel(event.type)}
                      </Badge>
                      <Badge
                        variant="outline"
                        className={
                          event.status === "planned"
                            ? "bg-green-500/10 text-green-500"
                            : "bg-gray-500/10 text-gray-500"
                        }
                      >
                        {event.status === "planned" ? "Upcoming" : "Past"}
                      </Badge>
                    </div>
                  </CardHeader>
                  <CardContent className="space-y-2">
                    <div className="flex items-center gap-2 text-sm text-muted-foreground">
                      <Calendar className="h-4 w-4" />
                      <span>
                        {formatDate(event.start_date)}
                        {event.end_date &&
                          event.start_date !== event.end_date &&
                          ` - ${formatDate(event.end_date)}`}
                      </span>
                    </div>
                    {(event.city || event.country) && (
                      <div className="flex items-center gap-2 text-sm text-muted-foreground">
                        <MapPin className="h-4 w-4" />
                        <span>
                          {event.city}
                          {event.city && event.country && ", "}
                          {event.country}
                        </span>
                      </div>
                    )}
                  </CardContent>
                </div>
              </Card>
            ))}
          </div>
        ) : (
          <div className="space-y-2">
            {isSuperAdmin && filteredEvents.length > 0 && (
              <div className="flex items-center gap-2 p-4 bg-card rounded-lg border mb-2">
                <Checkbox
                  checked={selectedEvents.size === filteredEvents.length}
                  onCheckedChange={handleSelectAll}
                />
                <span className="text-sm font-medium">Select All</span>
              </div>
            )}
            {filteredEvents.map((event) => (
              <Card
                key={event.id}
                className="hover:shadow-md transition-shadow"
              >
                <div className="flex items-center gap-4 p-4">
                  {isSuperAdmin && (
                    <Checkbox
                      checked={selectedEvents.has(event.id)}
                      onCheckedChange={() => handleSelectEvent(event.id)}
                      onClick={(e) => e.stopPropagation()}
                    />
                  )}
                  <div
                    className="flex-1 cursor-pointer"
                    onClick={() => navigate(`/events/${event.id}`)}
                  >
                    <div className="flex items-center justify-between">
                      <div>
                        <div className="flex items-center gap-2 mb-1">
                          <h3 className="font-semibold">{event.name}</h3>
                          {event.official_burn && (
                            <Badge
                              variant="outline"
                              className="bg-orange-500/10 text-orange-500 border-orange-500/20"
                            >
                              Official
                            </Badge>
                          )}
                        </div>
                        <div className="flex items-center gap-2 flex-wrap text-sm">
                          <Badge
                            variant="outline"
                            className={getTypeColor(event.type)}
                          >
                            {getTypeLabel(event.type)}
                          </Badge>
                          <Badge
                            variant="outline"
                            className={
                              event.status === "planned"
                                ? "bg-green-500/10 text-green-500"
                                : "bg-gray-500/10 text-gray-500"
                            }
                          >
                            {event.status === "planned" ? "Upcoming" : "Past"}
                          </Badge>
                        </div>
                      </div>
                      <div className="flex items-center gap-4 text-sm text-muted-foreground">
                        <div className="flex items-center gap-1">
                          <Calendar className="h-4 w-4" />
                          <span>
                            {formatDate(event.start_date)}
                            {event.end_date &&
                              event.start_date !== event.end_date &&
                              ` - ${formatDate(event.end_date)}`}
                          </span>
                        </div>
                        {(event.city || event.country) && (
                          <div className="flex items-center gap-1">
                            <MapPin className="h-4 w-4" />
                            <span>
                              {event.city}
                              {event.city && event.country && ", "}
                              {event.country}
                            </span>
                          </div>
                        )}
                        <span className="text-lg font-bold text-primary">
                          {event.year}
                        </span>
                      </div>
                    </div>
                  </div>
                </div>
              </Card>
            ))}
          </div>
        )}
      </main>
    </div>
  );
};

export default Events;
