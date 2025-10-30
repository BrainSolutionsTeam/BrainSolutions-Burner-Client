import { useState, useEffect, useRef } from "react";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { MultiSelect } from "@/components/ui/multi-select";
import L from "leaflet";
import "leaflet/dist/leaflet.css";
import { useNavigate } from "react-router-dom";
import PeopleService from "@/hooks/services/usePeople";
import EventsService from "@/hooks/services/useEvents";
import ParticipationsService from "@/hooks/services/useParticipations";
import CountriesService from "@/hooks/services/useCountries";

interface Person {
  id: string;
  display_name: string | null;
  first_name: string | null;
  last_name: string | null;
  city: string | null;
  country: string | null;
  lat: number | null;
  lng: number | null;
}

const PeopleMap = () => {
  const navigate = useNavigate();
  const mapContainer = useRef<HTMLDivElement>(null);
  const map = useRef<L.Map | null>(null);
  const markersLayer = useRef<L.LayerGroup | null>(null);

  const [filters, setFilters] = useState({
    countries: [] as string[],
    events: [] as string[],
  });

  // hooks to fetch people, countries, events, and participations
  const { data: people = [] } = PeopleService.usePeople();
  const { data: countries = [] } = CountriesService.useActiveCountries();
  const { data: events = [] } = EventsService.useEvents();
  const { data: participations = [] } =
    ParticipationsService.useParticipations();

  // const { data: people = [] } = useQuery({
  //   queryKey: ["people-map"],
  //   queryFn: async () => {
  //     const { data, error } = await supabase
  //       .from("people")
  //       .select("id, display_name, first_name, last_name, city, country, lat, lng")
  //       .not("lat", "is", null)
  //       .not("lng", "is", null);

  //     if (error) throw error;
  //     return data as Person[];
  //   },
  // });

  // const { data: countries = [] } = useQuery({
  //   queryKey: ["countries"],
  //   queryFn: async () => {
  //     const { data, error } = await supabase
  //       .from("countries")
  //       .select("name")
  //       .eq("active", true)
  //       .order("name");
  //     if (error) throw error;
  //     return data.map(c => c.name);
  //   },
  // });

  // const { data: events = [] } = useQuery({
  //   queryKey: ["events-list"],
  //   queryFn: async () => {
  //     const { data, error } = await supabase
  //       .from("events")
  //       .select("id, name")
  //       .order("name");
  //     if (error) throw error;
  //     return data;
  //   },
  // });

  // Get participations for filtering
  // const { data: participations = [] } = useQuery({
  //   queryKey: ["participations-for-filter"],
  //   queryFn: async () => {
  //     const { data, error } = await supabase
  //       .from("participations")
  //       .select("person_id, event_id");
  //     if (error) throw error;
  //     return data;
  //   },
  // });

  const filteredPeople = people.filter((person) => {
    if (
      filters.countries.length > 0 &&
      (!person.country || !filters.countries.includes(person.country))
    )
      return false;
    if (filters.events.length > 0) {
      const personEvents = participations
        .filter((p) => p.person_id === person.id)
        .map((p) => p.event_id);
      if (!filters.events.some((eventId) => personEvents.includes(eventId)))
        return false;
    }
    return true;
  });

  useEffect(() => {
    if (!mapContainer.current || map.current) return;

    // Initialize map
    map.current = L.map(mapContainer.current).setView([50.8503, 4.3517], 6);

    L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
      attribution:
        '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors',
    }).addTo(map.current);

    markersLayer.current = L.layerGroup().addTo(map.current);

    return () => {
      if (map.current) {
        map.current.remove();
        map.current = null;
      }
    };
  }, []);

  useEffect(() => {
    if (!map.current || !markersLayer.current) return;

    markersLayer.current.clearLayers();

    const peopleWithCoords = filteredPeople.filter((p) => p.lat && p.lng);

    if (peopleWithCoords.length === 0) return;

    const bounds = L.latLngBounds([]);

    peopleWithCoords.forEach((person) => {
      if (person.lat && person.lng) {
        const marker = L.marker([person.lat, person.lng], {
          icon: L.divIcon({
            className: "custom-marker",
            html: `<div style="background-color: hsl(var(--primary)); width: 24px; height: 24px; border-radius: 50%; border: 2px solid white; box-shadow: 0 2px 4px rgba(0,0,0,0.3);"></div>`,
            iconSize: [24, 24],
            iconAnchor: [12, 12],
          }),
        });

        const name =
          person.display_name ||
          `${person.first_name || ""} ${person.last_name || ""}`.trim() ||
          "Unknown";
        const location = [person.city, person.country]
          .filter(Boolean)
          .join(", ");

        marker.bindPopup(`
          <div style="min-width: 150px;">
            <strong style="font-size: 14px;">${name}</strong><br/>
            ${location ? `<small>${location}</small><br/>` : ""}
            <button 
              onclick="window.location.href='/people/${person.id}'" 
              style="margin-top: 8px; padding: 4px 12px; background: hsl(var(--primary)); color: white; border: none; border-radius: 4px; cursor: pointer; font-size: 12px;"
            >
              View Profile
            </button>
          </div>
        `);

        marker.addTo(markersLayer.current!);
        bounds.extend([person.lat, person.lng]);
      }
    });

    if (bounds.isValid()) {
      map.current.fitBounds(bounds, { padding: [50, 50] });
    }
  }, [filteredPeople]);

  return (
    <div className="min-h-screen bg-background">
      <div className="container mx-auto p-6">
        <div className="flex items-center justify-between mb-4">
          <div>
            <h1 className="text-3xl font-bold">People Map</h1>
            <p className="text-muted-foreground mt-1">
              {filteredPeople.length}{" "}
              {filteredPeople.length === 1 ? "person" : "people"} on map
            </p>
          </div>

          <Button variant="outline" onClick={() => navigate("/people")}>
            Back to Directory
          </Button>
        </div>

        <Card className="p-4 mb-4 relative z-10">
          <div className="flex flex-wrap gap-4 items-end">
            <div className="flex-1 min-w-[200px] space-y-2">
              <Label>Country</Label>
              <MultiSelect
                options={countries}
                selected={filters.countries}
                onChange={(selected) =>
                  setFilters({ ...filters, countries: selected })
                }
                placeholder="All countries"
              />
            </div>

            <div className="flex-1 min-w-[200px] space-y-2">
              <Label>Attended Events</Label>
              <MultiSelect
                options={events.map((e) => e.id)}
                selected={filters.events}
                onChange={(selected) =>
                  setFilters({ ...filters, events: selected })
                }
                placeholder="All events"
                formatLabel={(id) =>
                  events.find((e) => e.id === id)?.name || id
                }
              />
            </div>

            <Button
              variant="outline"
              onClick={() => setFilters({ countries: [], events: [] })}
            >
              Clear Filters
            </Button>
          </div>
        </Card>

        <Card className="overflow-hidden">
          <div ref={mapContainer} className="w-full h-[calc(100vh-280px)]" />
        </Card>
      </div>
    </div>
  );
};

export default PeopleMap;
