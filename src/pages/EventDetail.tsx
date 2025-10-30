import { useState, useEffect } from "react";
import { useNavigate, useParams } from "react-router-dom";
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
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";
import { useToast } from "@/hooks/use-toast";
import { ArrowLeft, Save, Trash2, Loader2 } from "lucide-react";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { EventParticipants } from "@/components/EventParticipants";
import { geocodeAddress, buildAddress } from "@/utils/geocoding";

import RegionsService from "@/hooks/services/useRegions";
import CountriesService from "@/hooks/services/useCountries";
import AdminLookupsService from "@/hooks/services/useAdminLookups";
import EventsService from "@/hooks/services/useEvents";

const EventDetail = () => {
  const { id } = useParams();
  const { user } = useAuth();
  const { isSuperAdmin, isRegionAdmin } = useUserRole();
  const navigate = useNavigate();
  const { toast } = useToast();

  const isNew = id === "new";
  const canEdit = isSuperAdmin || isRegionAdmin;

  const [loading, setLoading] = useState(!isNew);
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState(false);
  // Data from React Query service hooks (all hook calls at top-level, using optional pattern where needed)
  const { data: regions = [], isLoading: regionsLoading } =
    RegionsService.useRegions?.() ?? { data: [], isLoading: false };
  const { data: countries = [], isLoading: countriesLoading } =
    CountriesService.useCountries?.() ?? { data: [], isLoading: false };
  const { data: lookups = [], isLoading: lookupsLoading } =
    AdminLookupsService.useAdminLookups?.() ?? { data: [], isLoading: false };
  const eventStatuses = lookups
    ? lookups
        .filter((l: any) => l.type === "event_status")
        .map((l: any) => l.value)
    : [];
  const eventTypes = lookups
    ? lookups
        .filter((l: any) => l.type === "event_type")
        .map((l: any) => l.value)
    : [];
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [originalAddress, setOriginalAddress] = useState({
    address: "",
    city: "",
    country: "",
  });

  const [formData, setFormData] = useState({
    name: "",
    type: "other" as
      | "burn"
      | "burner_cafe"
      | "workshop"
      | "els"
      | "meetup"
      | "other",
    year: new Date().getFullYear(),
    start_date: "",
    end_date: "",
    country: "",
    city: "",
    address: "",
    website_url: "",
    official_burn: false,
    status: "planned" as "planned" | "past" | "cancelled",
    region_id: "",
    participants: 0,
  });

  // Event query hook (always call the hook, but only use data if not isNew)
  const {
    data: eventData,
    isLoading: eventLoading,
    error: eventError,
  } = EventsService.useEventById?.(id) ?? {
    data: null,
    isLoading: false,
    error: null,
  };

  useEffect(() => {
    if (!isNew && eventData) {
      setOriginalAddress({
        address: eventData.address || "",
        city: eventData.city || "",
        country: eventData.country || "",
      });
      setFormData({
        name: eventData.name || "",
        type: eventData.type || "other",
        year: eventData.year || new Date().getFullYear(),
        start_date: eventData.start_date || "",
        end_date: eventData.end_date || "",
        country: eventData.country || "",
        city: eventData.city || "",
        address: eventData.address || "",
        website_url: eventData.website_url || "",
        official_burn: eventData.official_burn || false,
        status: eventData.status || "planned",
        region_id: eventData.region_id || "",
        participants: eventData.participants || 0,
      });
      setLoading(false);
    } else if (isNew) {
      setLoading(false);
    }
  }, [eventData, isNew]);

  useEffect(() => {
    if (eventError) {
      toast({
        title: "Error loading event",
        description: eventError.message || "Could not load event.",
        variant: "destructive",
      });
      navigate("/events");
    }
  }, [eventError, navigate, toast]);

  // Mutation hooks (React Query)
  const createEventMutation = EventsService.useCreateEvent?.();
  const updateEventMutation = EventsService.useUpdateEvent?.();
  const deleteEventMutation = EventsService.useDeleteEvent?.();

  const handleSave = async () => {
    const errors: Record<string, string> = {};

    // Validation
    if (!formData.name) errors.name = "Name is required";
    if (!formData.year) errors.year = "Year is required";

    // Date validation
    if (formData.start_date && formData.end_date) {
      const startDate = new Date(formData.start_date);
      const endDate = new Date(formData.end_date);
      if (endDate < startDate) {
        errors.end_date = "End date cannot be before start date";
      }
    }

    if (Object.keys(errors).length > 0) {
      setFieldErrors(errors);
      toast({
        title: "Validation Error",
        description: Object.values(errors).join(", "),
        variant: "destructive",
      });
      return;
    }

    setFieldErrors({});
    setSaving(true);
    try {
      // Check if address has changed and geocode if needed
      const addressChanged =
        formData.address !== originalAddress.address ||
        formData.city !== originalAddress.city ||
        formData.country !== originalAddress.country;

      let lat = null;
      let lng = null;

      if (
        (isNew || addressChanged) &&
        (formData.address || formData.city || formData.country)
      ) {
        const fullAddress = buildAddress(
          formData.address,
          formData.city,
          formData.country
        );
        const geoResult = await geocodeAddress(fullAddress);
        if (geoResult) {
          lat = geoResult.lat;
          lng = geoResult.lng;
          toast({
            title: "Address geocoded",
            description: "Location coordinates updated successfully",
          });
        }
      }

      const eventPayload: any = {
        ...formData,
        created_by_user_id: user?.id,
      };

      // Only update lat/lng if we geocoded
      if (lat !== null && lng !== null) {
        eventPayload.lat = lat;
        eventPayload.lng = lng;
      }

      if (isNew) {
        await createEventMutation.mutateAsync(eventPayload);
        toast({ title: "Event created successfully" });
      } else {
        await updateEventMutation.mutateAsync({ id, ...eventPayload });
        toast({ title: "Event updated successfully" });
        // Update original address for future comparisons
        setOriginalAddress({
          address: formData.address,
          city: formData.city,
          country: formData.country,
        });
      }

      navigate("/events");
    } catch (error: any) {
      toast({
        title: "Error saving event",
        description: error.message,
        variant: "destructive",
      });
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    setDeleting(true);
    try {
      await deleteEventMutation.mutateAsync(id);
      toast({ title: "Event deleted successfully" });
      navigate("/events");
    } catch (error: any) {
      toast({
        title: "Error deleting event",
        description: error.message,
        variant: "destructive",
      });
    } finally {
      setDeleting(false);
    }
  };

  if (!canEdit) {
    return (
      <div className="flex min-h-screen items-center justify-center">
        <Card>
          <CardHeader>
            <CardTitle>Access Denied</CardTitle>
            <CardDescription>Only admins can manage events</CardDescription>
          </CardHeader>
        </Card>
      </div>
    );
  }

  if (
    loading ||
    regionsLoading ||
    countriesLoading ||
    lookupsLoading ||
    eventLoading
  ) {
    return (
      <div className="flex min-h-screen items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  return (
    <div
      className="min-h-screen"
      style={{ background: "var(--gradient-subtle)" }}
    >
      <header className="border-b bg-card/50 backdrop-blur-sm sticky top-0 z-50">
        <div className="container mx-auto flex h-16 items-center justify-between px-4">
          <Button variant="ghost" size="sm" onClick={() => navigate("/events")}>
            <ArrowLeft className="h-4 w-4 mr-2" />
            Back to Events
          </Button>
          <div className="flex gap-2">
            <Button onClick={handleSave} disabled={saving}>
              {saving ? (
                <Loader2 className="h-4 w-4 mr-2 animate-spin" />
              ) : (
                <Save className="h-4 w-4 mr-2" />
              )}
              Save
            </Button>
            {!isNew && isSuperAdmin && (
              <AlertDialog>
                <AlertDialogTrigger asChild>
                  <Button variant="destructive" disabled={deleting}>
                    <Trash2 className="h-4 w-4" />
                  </Button>
                </AlertDialogTrigger>
                <AlertDialogContent>
                  <AlertDialogHeader>
                    <AlertDialogTitle>Delete Event?</AlertDialogTitle>
                    <AlertDialogDescription>
                      This action cannot be undone. This will permanently delete
                      the event.
                    </AlertDialogDescription>
                  </AlertDialogHeader>
                  <AlertDialogFooter>
                    <AlertDialogCancel>Cancel</AlertDialogCancel>
                    <AlertDialogAction onClick={handleDelete}>
                      Delete
                    </AlertDialogAction>
                  </AlertDialogFooter>
                </AlertDialogContent>
              </AlertDialog>
            )}
          </div>
        </div>
      </header>

      <main className="container mx-auto p-6 max-w-4xl">
        <Card>
          <CardHeader>
            <CardTitle>{isNew ? "Create New Event" : "Edit Event"}</CardTitle>
            <CardDescription>
              {isNew ? "Add a new event to the system" : "Update event details"}
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-6">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-2 md:col-span-2">
                <Label htmlFor="name">Event Name *</Label>
                <Input
                  id="name"
                  value={formData.name}
                  onChange={(e) =>
                    setFormData({ ...formData, name: e.target.value })
                  }
                  placeholder="e.g., Burning Man 2025"
                  className={fieldErrors.name ? "border-destructive" : ""}
                />
                {fieldErrors.name && (
                  <p className="text-sm text-destructive">{fieldErrors.name}</p>
                )}
              </div>

              <div className="space-y-2">
                <Label htmlFor="type">Event Type</Label>
                <Select
                  value={formData.type}
                  onValueChange={(v: any) =>
                    setFormData({ ...formData, type: v })
                  }
                >
                  <SelectTrigger
                    className={fieldErrors.type ? "border-destructive" : ""}
                  >
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent className="bg-popover z-50">
                    {eventTypes.map((type) => (
                      <SelectItem key={type} value={type}>
                        {type.charAt(0).toUpperCase() +
                          type.slice(1).replace(/_/g, " ")}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                {fieldErrors.type && (
                  <p className="text-sm text-destructive">{fieldErrors.type}</p>
                )}
              </div>

              <div className="space-y-2">
                <Label htmlFor="year">Year *</Label>
                <Input
                  id="year"
                  type="number"
                  value={formData.year}
                  onChange={(e) =>
                    setFormData({ ...formData, year: parseInt(e.target.value) })
                  }
                  className={fieldErrors.year ? "border-destructive" : ""}
                />
                {fieldErrors.year && (
                  <p className="text-sm text-destructive">{fieldErrors.year}</p>
                )}
              </div>

              <div className="space-y-2">
                <Label htmlFor="start_date">Start Date</Label>
                <Input
                  id="start_date"
                  type="date"
                  value={formData.start_date}
                  onChange={(e) =>
                    setFormData({ ...formData, start_date: e.target.value })
                  }
                  className={fieldErrors.start_date ? "border-destructive" : ""}
                />
                {fieldErrors.start_date && (
                  <p className="text-sm text-destructive">
                    {fieldErrors.start_date}
                  </p>
                )}
              </div>

              <div className="space-y-2">
                <Label htmlFor="end_date">End Date</Label>
                <Input
                  id="end_date"
                  type="date"
                  value={formData.end_date}
                  onChange={(e) =>
                    setFormData({ ...formData, end_date: e.target.value })
                  }
                  className={fieldErrors.end_date ? "border-destructive" : ""}
                />
                {fieldErrors.end_date && (
                  <p className="text-sm text-destructive">
                    {fieldErrors.end_date}
                  </p>
                )}
              </div>

              <div className="space-y-2">
                <Label htmlFor="status">Status</Label>
                <Select
                  value={formData.status}
                  onValueChange={(v: any) =>
                    setFormData({ ...formData, status: v })
                  }
                >
                  <SelectTrigger
                    className={fieldErrors.status ? "border-destructive" : ""}
                  >
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent className="bg-popover z-50">
                    {eventStatuses.map((status) => (
                      <SelectItem key={status} value={status}>
                        {status.charAt(0).toUpperCase() + status.slice(1)}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                {fieldErrors.status && (
                  <p className="text-sm text-destructive">
                    {fieldErrors.status}
                  </p>
                )}
              </div>
              <div className="space-y-2">
                <Label htmlFor="region">Region</Label>
                <Select
                  value={formData.region_id}
                  onValueChange={(v) =>
                    setFormData({ ...formData, region_id: v })
                  }
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Select region" />
                  </SelectTrigger>
                  <SelectContent>
                    {regions.map((region: any) => (
                      <SelectItem key={region.id} value={region.id}>
                        {region.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-2">
                <Label htmlFor="city">City</Label>
                <Input
                  id="city"
                  value={formData.city}
                  onChange={(e) =>
                    setFormData({ ...formData, city: e.target.value })
                  }
                  placeholder="e.g., Black Rock City"
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="country">Country</Label>
                <Select
                  value={formData.country || "none"}
                  onValueChange={(v) =>
                    setFormData({ ...formData, country: v === "none" ? "" : v })
                  }
                >
                  <SelectTrigger className="bg-background">
                    <SelectValue placeholder="Select country" />
                  </SelectTrigger>
                  <SelectContent className="bg-popover z-50 max-h-[300px]">
                    <SelectItem value="none">Not specified</SelectItem>
                    {countries.map((country: any) => (
                      <SelectItem key={country.id} value={country.name}>
                        {country.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-2 md:col-span-2">
                <Label htmlFor="address">Full Address</Label>
                <Textarea
                  id="address"
                  value={formData.address}
                  onChange={(e) =>
                    setFormData({ ...formData, address: e.target.value })
                  }
                  placeholder="Full address or location details"
                />
              </div>

              <div className="space-y-2 md:col-span-2">
                <Label htmlFor="website_url">Website URL</Label>
                <Input
                  id="website_url"
                  type="url"
                  value={formData.website_url}
                  onChange={(e) =>
                    setFormData({ ...formData, website_url: e.target.value })
                  }
                  placeholder="https://example.com"
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="participants">Max Participants</Label>
                <Input
                  id="participants"
                  type="number"
                  value={formData.participants || ""}
                  onChange={(e) =>
                    setFormData({
                      ...formData,
                      participants: parseInt(e.target.value) || 0,
                    })
                  }
                  placeholder="Maximum number of participants"
                />
              </div>

              <div className="flex items-center space-x-2">
                <Switch
                  id="official_burn"
                  checked={formData.official_burn}
                  onCheckedChange={(checked) =>
                    setFormData({ ...formData, official_burn: checked })
                  }
                />
                <Label htmlFor="official_burn">Official Burn Event</Label>
              </div>
            </div>
          </CardContent>
        </Card>

        {!isNew && id && (
          <div className="mt-6">
            <EventParticipants eventId={id} />
          </div>
        )}
      </main>
    </div>
  );
};

export default EventDetail;
