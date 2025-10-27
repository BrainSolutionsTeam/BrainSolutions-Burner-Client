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
import { format } from "date-fns";

interface Event {
  id: string;
  name: string;
  city: string | null;
  country: string | null;
  lat: number | null;
  lng: number | null;
  region_id: string | null;
  start_date: string | null;
  end_date: string | null;
  type: string | null;
  status: string | null;
  year: number | null;
}

const EventsMap = () => {
  const navigate = useNavigate();
  const mapContainer = useRef<HTMLDivElement>(null);
  const map = useRef<L.Map | null>(null);
  const markersLayer = useRef<L.LayerGroup | null>(null);

  const [filters, setFilters] = useState({
    years: [] as string[],
    names: [] as string[],
    types: [] as string[],
    statuses: [] as string[],
  });

  const { data: events = [] } = useQuery({
    queryKey: ["events-map"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("events")
        .select("id, name, city, country, lat, lng, region_id, start_date, end_date, type, status, year")
        .not("lat", "is", null)
        .not("lng", "is", null);

      if (error) throw error;
      return data as Event[];
    },
  });

  const { data: regions = [] } = useQuery({
    queryKey: ["regions"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("regions")
        .select("*")
        .order("name");
      if (error) throw error;
      return data;
    },
  });

  const { data: eventTypes = [] } = useQuery({
    queryKey: ["event-types"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("admin_lookups")
        .select("value")
        .eq("type", "event_type")
        .eq("active", true);
      if (error) throw error;
      return data.map(d => d.value);
    },
  });

  const { data: eventStatuses = [] } = useQuery({
    queryKey: ["event-statuses"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("admin_lookups")
        .select("value")
        .eq("type", "event_status")
        .eq("active", true);
      if (error) throw error;
      return data.map(d => d.value);
    },
  });

  const years = Array.from(new Set(events.map(e => e.year?.toString() || new Date().getFullYear().toString())))
    .sort((a, b) => parseInt(b) - parseInt(a));

  const eventNames = Array.from(new Set(events.map(e => e.name))).sort();

  const filteredEvents = events.filter(event => {
    if (filters.years.length > 0 && (!event.year || !filters.years.includes(event.year.toString()))) return false;
    if (filters.names.length > 0 && !filters.names.includes(event.name)) return false;
    if (filters.types.length > 0 && (!event.type || !filters.types.includes(event.type))) return false;
    if (filters.statuses.length > 0 && (!event.status || !filters.statuses.includes(event.status))) return false;
    return true;
  });

  useEffect(() => {
    if (!mapContainer.current || map.current) return;

    // Initialize map
    map.current = L.map(mapContainer.current).setView([50.8503, 4.3517], 6);

    L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
      attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors',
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

    if (filteredEvents.length === 0) return;

    const bounds = L.latLngBounds([]);

    filteredEvents.forEach(event => {
      if (event.lat && event.lng) {
        const marker = L.marker([event.lat, event.lng], {
          icon: L.divIcon({
            className: "custom-marker",
            html: `<div style="background-color: hsl(var(--accent)); width: 28px; height: 28px; border-radius: 50%; border: 2px solid white; box-shadow: 0 2px 4px rgba(0,0,0,0.3); display: flex; align-items: center; justify-content: center; color: white; font-size: 16px;">📍</div>`,
            iconSize: [28, 28],
            iconAnchor: [14, 14],
          }),
        });

        const location = [event.city, event.country].filter(Boolean).join(", ");
        const dates = event.start_date 
          ? `${format(new Date(event.start_date), "dd/MM/yyyy")}${event.end_date ? ` - ${format(new Date(event.end_date), "dd/MM/yyyy")}` : ''}`
          : '';

        marker.bindPopup(`
          <div style="min-width: 200px;">
            <strong style="font-size: 14px;">${event.name}</strong><br/>
            ${location ? `<small>${location}</small><br/>` : ''}
            ${dates ? `<small>${dates}</small><br/>` : ''}
            ${event.status ? `<small><strong>Status:</strong> ${event.status}</small><br/>` : ''}
            <button 
              onclick="window.location.href='/events/${event.id}'" 
              style="margin-top: 8px; padding: 4px 12px; background: hsl(var(--accent)); color: white; border: none; border-radius: 4px; cursor: pointer; font-size: 12px;"
            >
              View Event
            </button>
          </div>
        `);

        marker.addTo(markersLayer.current!);
        bounds.extend([event.lat, event.lng]);
      }
    });

    if (bounds.isValid()) {
      map.current.fitBounds(bounds, { padding: [50, 50] });
    }
  }, [filteredEvents]);

  return (
    <div className="min-h-screen bg-background">
      <div className="container mx-auto p-6">
        <div className="flex items-center justify-between mb-4">
          <div>
            <h1 className="text-3xl font-bold">Events Map</h1>
            <p className="text-muted-foreground mt-1">
              {filteredEvents.length} {filteredEvents.length === 1 ? 'event' : 'events'} on map
            </p>
          </div>

          <Button variant="outline" onClick={() => navigate("/events")}>
            Back to Events
          </Button>
        </div>

        <Card className="p-4 mb-4 relative z-10">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 xl:grid-cols-5 gap-4 items-end">
            <div className="space-y-2">
              <Label>Year</Label>
              <MultiSelect
                options={years}
                selected={filters.years}
                onChange={(selected) => setFilters({ ...filters, years: selected })}
                placeholder="All years"
              />
            </div>

            <div className="space-y-2">
              <Label>Event Name</Label>
              <MultiSelect
                options={eventNames}
                selected={filters.names}
                onChange={(selected) => setFilters({ ...filters, names: selected })}
                placeholder="All events"
              />
            </div>

            <div className="space-y-2">
              <Label>Type</Label>
              <MultiSelect
                options={eventTypes}
                selected={filters.types}
                onChange={(selected) => setFilters({ ...filters, types: selected })}
                placeholder="All types"
                formatLabel={(type) => type.charAt(0).toUpperCase() + type.slice(1).replace(/_/g, ' ')}
              />
            </div>

            <div className="space-y-2">
              <Label>Status</Label>
              <MultiSelect
                options={eventStatuses}
                selected={filters.statuses}
                onChange={(selected) => setFilters({ ...filters, statuses: selected })}
                placeholder="All statuses"
                formatLabel={(status) => status.charAt(0).toUpperCase() + status.slice(1)}
              />
            </div>

            <Button 
              variant="outline"
              onClick={() => setFilters({ years: [], names: [], types: [], statuses: [] })}
              className="md:col-span-2 lg:col-span-4 xl:col-span-1"
            >
              Clear Filters
            </Button>
          </div>
        </Card>

        <Card className="overflow-hidden">
          <div ref={mapContainer} className="w-full h-[calc(100vh-320px)]" />
        </Card>
      </div>
    </div>
  );
};

export default EventsMap;
