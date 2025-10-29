import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import { useUserRole } from "@/hooks/useUserRole";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Avatar, AvatarImage, AvatarFallback } from "@/components/ui/avatar";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { useToast } from "@/hooks/use-toast";
import {
  Search,
  Filter,
  Users,
  MapPin,
  Mail,
  Globe,
  Plus,
  ArrowLeft,
  LayoutGrid,
  List,
  Trash2,
  Upload,
  Phone,
  AtSign,
  Facebook,
  MessageCircle,
} from "lucide-react";
import { Checkbox } from "@/components/ui/checkbox";
import { MultiSelect } from "@/components/ui/multi-select";
import facebookIcon from "@/assets/facebook-icon.png";
import instagramIcon from "@/assets/instagram-icon.png";
import discordIcon from "@/assets/discord-icon.png";

interface Person {
  id: string;
  display_name: string | null;
  burner_name: string | null;
  first_name: string | null;
  last_name: string | null;
  email: string | null;
  phone: string | null;
  country: string | null;
  city: string | null;
  address: string | null;
  nationality: string | null;
  gender: string | null;
  roles_in_community: string[];
  skills: string[];
  interests: string[];
  camps: string[];
  languages: string[];
  instagram: string | null;
  discord_name: string | null;
  facebook_url: string | null;
  website: string | null;
  picture_url: string | null;
  visibility_level: string;
  consent_map_visibility: boolean;
  consent_email_contact: boolean;
  newsletter_belgian_burners: boolean;
  region_id: string | null;
  regions: { name: string } | null;
}

interface Filters {
  region_id: string;
  genders: string[];
  countries: string[];
  nationalities: string[];
  skills: string[];
  interests: string[];
  community_roles: string[];
  camps: string[];
  languages: string[];
  event_roles: string[];
  events_attended: string[];
  participation_statuses: string[];
  newsletter: string;
  email_consent: string;
}

const People = () => {
  const { user, loading: authLoading } = useAuth();
  const { isSuperAdmin, isRegionAdmin, loading: roleLoading } = useUserRole();
  const navigate = useNavigate();
  const { toast } = useToast();

  const [people, setPeople] = useState<Person[]>([]);
  const [filteredPeople, setFilteredPeople] = useState<Person[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState("");
  const [viewMode, setViewMode] = useState<"card" | "list">("card");
  const [selectedPeople, setSelectedPeople] = useState<Set<string>>(new Set());
  const [isDeleting, setIsDeleting] = useState(false);
  const [filters, setFilters] = useState<Filters>({
    region_id: "",
    genders: [],
    countries: [],
    nationalities: [],
    skills: [],
    interests: [],
    community_roles: [],
    camps: [],
    languages: [],
    event_roles: [],
    events_attended: [],
    participation_statuses: [],
    newsletter: "",
    email_consent: "",
  });

  const [regions, setRegions] = useState<{ id: string; name: string }[]>([]);
  const [countries, setCountries] = useState<string[]>([]);
  const [nationalities, setNationalities] = useState<string[]>([]);
  const [genders, setGenders] = useState<string[]>([]);
  const [skills, setSkills] = useState<string[]>([]);
  const [interests, setInterests] = useState<string[]>([]);
  const [communityRoles, setCommunityRoles] = useState<string[]>([]);
  const [camps, setCamps] = useState<string[]>([]);
  const [languages, setLanguages] = useState<string[]>([]);
  const [events, setEvents] = useState<
    { id: string; name: string; year: number }[]
  >([]);
  const [eventRoles, setEventRoles] = useState<string[]>([]);
  const [participationStatuses, setParticipationStatuses] = useState<string[]>(
    []
  );

  useEffect(() => {
    if (!authLoading && !user) {
      navigate("/auth");
    }
  }, [user, authLoading, navigate]);

  useEffect(() => {
    if (user) {
      fetchFilterOptions();
      fetchPeople();
    }
  }, [user]);

  useEffect(() => {
    applyFilters();
  }, [searchQuery, filters, people]);

  const fetchFilterOptions = async () => {
    try {
      // Fetch regions
      const { data: regionsData } = await supabase
        .from("regions")
        .select("id, name")
        .order("name");
      if (regionsData) setRegions(regionsData);

      // Fetch countries
      const { data: countriesData } = await supabase
        .from("countries")
        .select("name")
        .eq("active", true)
        .order("name");
      if (countriesData) setCountries(countriesData.map((c) => c.name));

      // Fetch lookup values
      const { data: lookupsData } = await supabase
        .from("admin_lookups")
        .select("type, value")
        .eq("active", true);

      if (lookupsData) {
        setGenders(
          lookupsData.filter((l) => l.type === "gender").map((l) => l.value)
        );
        setSkills(
          lookupsData.filter((l) => l.type === "skill").map((l) => l.value)
        );
        setInterests(
          lookupsData.filter((l) => l.type === "interest").map((l) => l.value)
        );
        setCommunityRoles(
          lookupsData
            .filter((l) => l.type === "community_role")
            .map((l) => l.value)
        );
        setEventRoles(
          lookupsData
            .filter((l) => l.type === "participation_role")
            .map((l) => l.value)
        );
        setParticipationStatuses(
          lookupsData
            .filter((l) => l.type === "participation_status")
            .map((l) => l.value)
        );
      }

      // Fetch events
      const { data: eventsData } = await supabase
        .from("events")
        .select("id, name, year")
        .order("year", { ascending: false })
        .order("name");
      if (eventsData) setEvents(eventsData);

      // Fetch unique nationalities and languages from people
      const { data: peopleData } = await supabase
        .from("people")
        .select("nationality, languages, camps");

      if (peopleData) {
        const uniqueNationalities = [
          ...new Set(peopleData.map((p) => p.nationality).filter(Boolean)),
        ].sort();
        setNationalities(uniqueNationalities);

        const allLanguages = new Set<string>();
        peopleData.forEach((p) => {
          p.languages?.forEach((lang: string) => allLanguages.add(lang));
        });
        setLanguages([...allLanguages].sort());

        const allCamps = new Set<string>();
        peopleData.forEach((p) => {
          p.camps?.forEach((camp: string) => allCamps.add(camp));
        });
        setCamps([...allCamps].sort());
      }
    } catch (error) {
      console.error("Error fetching filter options:", error);
    }
  };

  const fetchPeople = async () => {
    try {
      setLoading(true);

      // Fetch people with participations
      const { data: peopleData, error: peopleError } = await supabase
        .from("people")
        .select(
          `
          *,
          regions:region_id (name)
        `
        )
        .order("display_name", { ascending: true });

      if (peopleError) throw peopleError;

      // Fetch all participations
      const { data: participationsData } = await supabase
        .from("participations")
        .select("person_id, event_id, role");

      // Combine data
      if (peopleData) {
        const peopleWithParticipations = peopleData.map((person) => ({
          ...person,
          participations:
            participationsData?.filter((p) => p.person_id === person.id) || [],
        }));

        setPeople(peopleWithParticipations);

        // Extract unique languages and camps
        const uniqueLanguages = [
          ...new Set(peopleData.flatMap((p) => p.languages || [])),
        ].sort();
        setLanguages(uniqueLanguages);

        const uniqueCamps = [
          ...new Set(peopleData.flatMap((p) => p.camps || [])),
        ].sort();
        setCamps(uniqueCamps);
      }
    } catch (error: any) {
      toast({
        title: "Error loading people",
        description: error.message,
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  const applyFilters = () => {
    let filtered = [...people];

    // Search filter
    if (searchQuery) {
      const query = searchQuery.toLowerCase();
      filtered = filtered.filter(
        (p) =>
          p.display_name?.toLowerCase().includes(query) ||
          p.burner_name?.toLowerCase().includes(query) ||
          p.first_name?.toLowerCase().includes(query) ||
          p.last_name?.toLowerCase().includes(query) ||
          p.email?.toLowerCase().includes(query)
      );
    }

    // Region filter
    if (filters.region_id) {
      filtered = filtered.filter((p) => p.region_id === filters.region_id);
    }

    // Gender multiselect filter
    if (filters.genders.length > 0) {
      filtered = filtered.filter(
        (p) => p.gender && filters.genders.includes(p.gender)
      );
    }

    // Country multiselect filter
    if (filters.countries.length > 0) {
      filtered = filtered.filter(
        (p) => p.country && filters.countries.includes(p.country)
      );
    }

    // Skills multiselect filter
    if (filters.skills.length > 0) {
      filtered = filtered.filter((p) =>
        p.skills?.some((skill) => filters.skills.includes(skill))
      );
    }

    // Interests multiselect filter
    if (filters.interests.length > 0) {
      filtered = filtered.filter((p) =>
        p.interests?.some((interest) => filters.interests.includes(interest))
      );
    }

    // Community roles multiselect filter
    if (filters.community_roles.length > 0) {
      filtered = filtered.filter((p) =>
        p.roles_in_community?.some((role) =>
          filters.community_roles.includes(role)
        )
      );
    }

    // Camps multiselect filter
    if (filters.camps.length > 0) {
      filtered = filtered.filter((p) =>
        p.camps?.some((camp) => filters.camps.includes(camp))
      );
    }

    // Nationality filter
    if (filters.nationalities.length > 0) {
      filtered = filtered.filter(
        (p) => p.nationality && filters.nationalities.includes(p.nationality)
      );
    }

    // Languages multiselect filter
    if (filters.languages.length > 0) {
      filtered = filtered.filter((p) =>
        p.languages?.some((lang) => filters.languages.includes(lang))
      );
    }

    // Newsletter filter
    if (filters.newsletter === "yes") {
      filtered = filtered.filter((p) => p.newsletter_belgian_burners === true);
    } else if (filters.newsletter === "no") {
      filtered = filtered.filter((p) => p.newsletter_belgian_burners === false);
    }

    // Email consent filter
    if (filters.email_consent === "yes") {
      filtered = filtered.filter((p) => p.consent_email_contact === true);
    } else if (filters.email_consent === "no") {
      filtered = filtered.filter((p) => p.consent_email_contact === false);
    }

    // Event roles filter
    if (filters.event_roles.length > 0) {
      filtered = filtered.filter((p) =>
        (p as any).participations?.some((part: any) =>
          part.role?.some((r: string) => filters.event_roles.includes(r))
        )
      );
    }

    // Events attended filter
    if (filters.events_attended.length > 0) {
      filtered = filtered.filter((p) =>
        (p as any).participations?.some((part: any) =>
          filters.events_attended.includes(part.event_id)
        )
      );
    }

    // Participation status filter
    if (filters.participation_statuses.length > 0) {
      filtered = filtered.filter((p) =>
        (p as any).participations?.some((part: any) =>
          filters.participation_statuses.includes(part.status)
        )
      );
    }

    setFilteredPeople(filtered);
  };

  const resetFilters = () => {
    setFilters({
      region_id: "",
      genders: [],
      countries: [],
      nationalities: [],
      skills: [],
      interests: [],
      community_roles: [],
      camps: [],
      languages: [],
      event_roles: [],
      events_attended: [],
      participation_statuses: [],
      newsletter: "",
      email_consent: "",
    });
    setSearchQuery("");
  };

  const getDisplayName = (person: Person) => {
    return (
      person.display_name ||
      person.burner_name ||
      `${person.first_name || ""} ${person.last_name || ""}`.trim() ||
      "Anonymous Burner"
    );
  };

  const handleSelectPerson = (personId: string) => {
    const newSelected = new Set(selectedPeople);
    if (newSelected.has(personId)) {
      newSelected.delete(personId);
    } else {
      newSelected.add(personId);
    }
    setSelectedPeople(newSelected);
  };

  const handleSelectAll = () => {
    if (selectedPeople.size === filteredPeople.length) {
      setSelectedPeople(new Set());
    } else {
      setSelectedPeople(new Set(filteredPeople.map((p) => p.id)));
    }
  };

  const handleBulkDelete = async () => {
    if (!isSuperAdmin || selectedPeople.size === 0) return;

    const count = selectedPeople.size;
    const label = count === 1 ? "person" : "people";

    if (!confirm(`Are you sure you want to delete ${count} ${label}?`)) return;

    setIsDeleting(true);
    try {
      const { error } = await supabase
        .from("people")
        .delete()
        .in("id", Array.from(selectedPeople));

      if (error) throw error;

      toast({
        title: "Success",
        description: `Deleted ${count} ${label}`,
      });

      setSelectedPeople(new Set());
      fetchPeople();
    } catch (error: any) {
      toast({
        title: "Error deleting people",
        description: error.message,
        variant: "destructive",
      });
    } finally {
      setIsDeleting(false);
    }
  };

  const handleUploadPicture = async (personId: string, file: File) => {
    try {
      const fileExt = file.name.split(".").pop();
      const filePath = `${user?.id}/${personId}.${fileExt}`;

      const { error: uploadError } = await supabase.storage
        .from("profile-pictures")
        .upload(filePath, file, { upsert: true });

      if (uploadError) throw uploadError;

      const {
        data: { publicUrl },
      } = supabase.storage.from("profile-pictures").getPublicUrl(filePath);

      const { error: updateError } = await supabase
        .from("people")
        .update({ picture_url: publicUrl })
        .eq("id", personId);

      if (updateError) throw updateError;

      toast({
        title: "Success",
        description: "Picture uploaded successfully",
      });

      fetchPeople();
    } catch (error: any) {
      toast({
        title: "Error uploading picture",
        description: error.message,
        variant: "destructive",
      });
    }
  };

  const canSeeAddress = isSuperAdmin || isRegionAdmin;

  if (authLoading || roleLoading) {
    return (
      <div className="flex min-h-screen items-center justify-center">
        <div className="text-center">
          <div className="h-8 w-8 animate-spin rounded-full border-4 border-primary border-t-transparent mx-auto mb-4" />
          <p className="text-muted-foreground">Loading...</p>
        </div>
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
          <div className="flex items-center gap-4">
            <Button variant="ghost" size="sm" onClick={() => navigate("/")}>
              <ArrowLeft className="h-4 w-4 mr-2" />
              Back
            </Button>
            <div className="flex items-center gap-2">
              <Users className="h-6 w-6 text-primary" />
              <h1 className="text-xl font-bold">People Directory</h1>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <Button onClick={() => navigate("/people/map")} variant="outline">
              <MapPin className="h-4 w-4 mr-2" />
              Map View
            </Button>
            <Button onClick={() => navigate("/people/new")}>
              <Plus className="h-4 w-4 mr-2" />
              {isSuperAdmin || isRegionAdmin ? "Add Person" : "Create Profile"}
            </Button>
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
                placeholder="Search by name, burner name, or email..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="pl-10"
              />
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
              <div className="space-y-2">
                <label className="text-sm font-medium">Region</label>
                <MultiSelect
                  options={regions.map((r) => r.id)}
                  selected={filters.region_id ? [filters.region_id] : []}
                  onChange={(selected) =>
                    setFilters({ ...filters, region_id: selected[0] || "" })
                  }
                  placeholder="All regions"
                  formatLabel={(id) =>
                    regions.find((r) => r.id === id)?.name || id
                  }
                />
              </div>

              <div className="space-y-2">
                <label className="text-sm font-medium">Country</label>
                <MultiSelect
                  options={countries}
                  selected={filters.countries}
                  onChange={(selected) =>
                    setFilters({ ...filters, countries: selected })
                  }
                  placeholder="All countries"
                />
              </div>

              <div className="space-y-2">
                <label className="text-sm font-medium">
                  Role in Events Attended
                </label>
                <MultiSelect
                  options={eventRoles}
                  selected={filters.event_roles}
                  onChange={(selected) =>
                    setFilters({ ...filters, event_roles: selected })
                  }
                  placeholder="Any role"
                />
              </div>

              <div className="space-y-2">
                <label className="text-sm font-medium">Events Attended</label>
                <MultiSelect
                  options={events.map((e) => e.id)}
                  selected={filters.events_attended}
                  onChange={(selected) =>
                    setFilters({ ...filters, events_attended: selected })
                  }
                  placeholder="Any event"
                  formatLabel={(id) => {
                    const event = events.find((e) => e.id === id);
                    return event ? `${event.name} (${event.year})` : id;
                  }}
                />
              </div>
            </div>

            <div className="flex items-center justify-between">
              <div className="text-sm text-muted-foreground">
                <p>
                  Showing {filteredPeople.length} of {people.length} people
                  {selectedPeople.size > 0 &&
                    ` • ${selectedPeople.size} selected`}
                </p>
              </div>
              <div className="flex items-center gap-2">
                {isSuperAdmin && selectedPeople.size > 0 && (
                  <Button
                    variant="destructive"
                    size="sm"
                    onClick={handleBulkDelete}
                    disabled={isDeleting}
                  >
                    <Trash2 className="h-4 w-4 mr-2" />
                    Delete ({selectedPeople.size})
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
                {(filters.region_id ||
                  filters.countries.length > 0 ||
                  filters.event_roles.length > 0 ||
                  filters.events_attended.length > 0 ||
                  searchQuery) && (
                  <Button variant="ghost" size="sm" onClick={resetFilters}>
                    Clear Filters
                  </Button>
                )}
              </div>
            </div>
          </CardContent>
        </Card>

        {/* People Grid */}
        {loading ? (
          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
            {[...Array(6)].map((_, i) => (
              <Card key={i}>
                <CardHeader>
                  <Skeleton className="h-4 w-3/4" />
                  <Skeleton className="h-3 w-1/2" />
                </CardHeader>
                <CardContent>
                  <Skeleton className="h-20 w-full" />
                </CardContent>
              </Card>
            ))}
          </div>
        ) : filteredPeople.length === 0 ? (
          <Card>
            <CardContent className="flex flex-col items-center justify-center py-12">
              <Users className="h-12 w-12 text-muted-foreground mb-4" />
              <p className="text-lg font-medium mb-2">No people found</p>
              <p className="text-sm text-muted-foreground mb-4">
                Try adjusting your search or filters
              </p>
              <Button variant="outline" onClick={resetFilters}>
                Reset Filters
              </Button>
            </CardContent>
          </Card>
        ) : viewMode === "card" ? (
          <div className="grid gap-8 md:grid-cols-2 lg:grid-cols-3">
            {filteredPeople.map((person) => (
              <Card
                key={person.id}
                className="hover:shadow-lg transition-all duration-300 relative m-1"
              >
                {isSuperAdmin && (
                  <div
                    className="absolute top-4 left-4 z-10"
                    onClick={(e) => e.stopPropagation()}
                  >
                    <Checkbox
                      checked={selectedPeople.has(person.id)}
                      onCheckedChange={() => handleSelectPerson(person.id)}
                    />
                  </div>
                )}
                <div
                  className="cursor-pointer"
                  onClick={() => navigate(`/people/${person.id}`)}
                >
                  <CardHeader className={isSuperAdmin ? "pl-12" : ""}>
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex-1 min-w-0">
                        <CardTitle className="text-lg truncate">
                          {getDisplayName(person)}
                        </CardTitle>
                        {person.burner_name &&
                          person.burner_name !== person.display_name && (
                            <CardDescription className="truncate">
                              "{person.burner_name}"
                            </CardDescription>
                          )}
                      </div>
                      <div className="relative group flex-shrink-0">
                        <Avatar className="h-16 w-16">
                          <AvatarImage
                            src={person.picture_url || undefined}
                            alt={getDisplayName(person)}
                          />
                          <AvatarFallback className="bg-gradient-to-br from-primary to-accent text-white font-bold text-xl">
                            {getDisplayName(person).charAt(0).toUpperCase()}
                          </AvatarFallback>
                        </Avatar>
                        <label className="absolute inset-0 rounded-full bg-black/50 opacity-0 group-hover:opacity-100 transition-opacity cursor-pointer flex items-center justify-center">
                          <Upload className="h-5 w-5 text-white" />
                          <input
                            type="file"
                            accept="image/*"
                            className="hidden"
                            onChange={(e) => {
                              const file = e.target.files?.[0];
                              if (file) handleUploadPicture(person.id, file);
                            }}
                            onClick={(e) => e.stopPropagation()}
                          />
                        </label>
                      </div>
                    </div>
                  </CardHeader>
                  <CardContent className="space-y-3">
                    {canSeeAddress && person.address && (
                      <div className="flex items-center gap-2 text-sm">
                        <MapPin className="h-4 w-4 text-muted-foreground flex-shrink-0" />
                        <span className="truncate">{person.address}</span>
                      </div>
                    )}

                    {(person.city || person.country) && (
                      <div className="flex items-center gap-2 text-sm">
                        <MapPin className="h-4 w-4 text-muted-foreground flex-shrink-0" />
                        <span className="truncate">
                          {[person.city, person.country]
                            .filter(Boolean)
                            .join(", ")}
                        </span>
                      </div>
                    )}

                    {person.roles_in_community &&
                      person.roles_in_community.length > 0 && (
                        <div className="flex flex-wrap gap-1">
                          {person.roles_in_community.slice(0, 3).map((role) => (
                            <Badge
                              key={role}
                              variant="secondary"
                              className="text-xs"
                            >
                              {role}
                            </Badge>
                          ))}
                          {person.roles_in_community.length > 3 && (
                            <Badge variant="secondary" className="text-xs">
                              +{person.roles_in_community.length - 3}
                            </Badge>
                          )}
                        </div>
                      )}

                    {person.skills && person.skills.length > 0 && (
                      <div className="flex flex-wrap gap-1">
                        {person.skills.slice(0, 3).map((skill) => (
                          <Badge
                            key={skill}
                            variant="outline"
                            className="text-xs"
                          >
                            {skill}
                          </Badge>
                        ))}
                        {person.skills.length > 3 && (
                          <Badge variant="outline" className="text-xs">
                            +{person.skills.length - 3}
                          </Badge>
                        )}
                      </div>
                    )}

                    <div className="flex gap-2 pt-2">
                      {person.email && (
                        <Button
                          variant="ghost"
                          size="icon"
                          asChild
                          onClick={(e) => e.stopPropagation()}
                        >
                          <a href={`mailto:${person.email}`}>
                            <Mail className="h-4 w-4" />
                          </a>
                        </Button>
                      )}
                      {person.phone && (
                        <Button
                          variant="ghost"
                          size="icon"
                          asChild
                          onClick={(e) => e.stopPropagation()}
                        >
                          <a href={`tel:${person.phone}`}>
                            <Phone className="h-4 w-4" />
                          </a>
                        </Button>
                      )}
                      {person.instagram && (
                        <Button
                          variant="ghost"
                          size="icon"
                          className="p-1"
                          asChild
                          onClick={(e) => e.stopPropagation()}
                        >
                          <a
                            href={`https://instagram.com/${person.instagram.replace(
                              "@",
                              ""
                            )}`}
                            target="_blank"
                            rel="noopener noreferrer"
                          >
                            <img
                              src={instagramIcon}
                              alt="Instagram"
                              className="h-5 w-5 object-contain"
                            />
                          </a>
                        </Button>
                      )}
                      {person.discord_name && (
                        <Button
                          variant="ghost"
                          size="icon"
                          className="p-1"
                          asChild
                          onClick={(e) => e.stopPropagation()}
                        >
                          <a
                            href="#"
                            onClick={(e) => {
                              e.preventDefault();
                              toast({
                                title: "Discord",
                                description: person.discord_name || "",
                              });
                            }}
                          >
                            <img
                              src={discordIcon}
                              alt="Discord"
                              className="h-5 w-5 object-contain"
                            />
                          </a>
                        </Button>
                      )}
                      {person.facebook_url && (
                        <Button
                          variant="ghost"
                          size="icon"
                          className="p-1"
                          asChild
                          onClick={(e) => e.stopPropagation()}
                        >
                          <a
                            href={person.facebook_url}
                            target="_blank"
                            rel="noopener noreferrer"
                          >
                            <img
                              src={facebookIcon}
                              alt="Facebook"
                              className="h-5 w-5 object-contain"
                            />
                          </a>
                        </Button>
                      )}
                      {person.website && (
                        <Button
                          variant="ghost"
                          size="icon"
                          asChild
                          onClick={(e) => e.stopPropagation()}
                        >
                          <a
                            href={person.website}
                            target="_blank"
                            rel="noopener noreferrer"
                          >
                            <Globe className="h-4 w-4" />
                          </a>
                        </Button>
                      )}
                    </div>
                  </CardContent>
                </div>
              </Card>
            ))}
          </div>
        ) : (
          <div className="space-y-2">
            {isSuperAdmin && filteredPeople.length > 0 && (
              <div className="flex items-center gap-2 p-4 bg-card rounded-lg border mb-2">
                <Checkbox
                  checked={selectedPeople.size === filteredPeople.length}
                  onCheckedChange={handleSelectAll}
                />
                <span className="text-sm font-medium">Select All</span>
              </div>
            )}
            {filteredPeople.map((person) => (
              <Card
                key={person.id}
                className="hover:shadow-md transition-shadow"
              >
                <div className="flex items-center gap-4 p-4">
                  {isSuperAdmin && (
                    <Checkbox
                      checked={selectedPeople.has(person.id)}
                      onCheckedChange={() => handleSelectPerson(person.id)}
                      onClick={(e) => e.stopPropagation()}
                    />
                  )}
                  <div className="relative group">
                    {person.picture_url ? (
                      <img
                        src={person.picture_url}
                        alt={getDisplayName(person)}
                        className="h-12 w-12 rounded-full object-cover"
                      />
                    ) : (
                      <div className="h-12 w-12 rounded-full bg-gradient-to-br from-primary to-accent flex items-center justify-center text-white font-bold">
                        {getDisplayName(person).charAt(0).toUpperCase()}
                      </div>
                    )}
                    <label className="absolute inset-0 rounded-full bg-black/50 opacity-0 group-hover:opacity-100 transition-opacity cursor-pointer flex items-center justify-center">
                      <Upload className="h-5 w-5 text-white" />
                      <input
                        type="file"
                        accept="image/*"
                        className="hidden"
                        onChange={(e) => {
                          const file = e.target.files?.[0];
                          if (file) handleUploadPicture(person.id, file);
                        }}
                        onClick={(e) => e.stopPropagation()}
                      />
                    </label>
                  </div>
                  <div
                    className="flex-1 cursor-pointer"
                    onClick={() => navigate(`/people/${person.id}`)}
                  >
                    <div className="flex items-center justify-between">
                      <div>
                        <h3 className="font-semibold">
                          {getDisplayName(person)}
                        </h3>
                        {person.burner_name &&
                          person.burner_name !== person.display_name && (
                            <p className="text-sm text-muted-foreground">
                              "{person.burner_name}"
                            </p>
                          )}
                      </div>
                      <div className="flex items-center gap-4 text-sm text-muted-foreground">
                        {(person.country || person.city) && (
                          <div className="flex items-center gap-1">
                            <MapPin className="h-4 w-4" />
                            <span>
                              {person.city && person.country
                                ? `${person.city}, ${person.country}`
                                : person.city || person.country}
                            </span>
                          </div>
                        )}
                        {person.roles_in_community &&
                          person.roles_in_community.length > 0 && (
                            <div className="flex gap-1">
                              {person.roles_in_community
                                .slice(0, 2)
                                .map((role) => (
                                  <Badge
                                    key={role}
                                    variant="secondary"
                                    className="text-xs"
                                  >
                                    {role}
                                  </Badge>
                                ))}
                              {person.roles_in_community.length > 2 && (
                                <Badge variant="secondary" className="text-xs">
                                  +{person.roles_in_community.length - 2}
                                </Badge>
                              )}
                            </div>
                          )}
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

export default People;
