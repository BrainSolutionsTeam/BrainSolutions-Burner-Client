import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useToast } from "../use-toast";
import apiFetch from "@/lib/apiFetch";

export interface Event {
  id?: string;
  name: string;
  year: number;
  [key: string]: any;
}

const EventsService = {
  useEvents() {
    return useQuery<Event[]>({
      queryKey: ["events"],
      queryFn: async () => {
        const res = await apiFetch("/api/events");
        return res.json();
      },
    });
  },

  useEventById(id: string) {
    return useQuery<Event>({
      queryKey: ["events", id],
      queryFn: async () => {
        const res = await apiFetch(`/api/events/${id}`);
        return res.json();
      },
      enabled: !!id,
    });
  },

  useEventSearch(name: string, year: number) {
    return useQuery<Event[]>({
      queryKey: ["events", "search", name, year],
      queryFn: async () => {
        const res = await apiFetch(
          `/api/events/search/${encodeURIComponent(name)}/${year}`
        );
        return res.json();
      },
      enabled: !!name && !!year,
    });
  },

  useCreateEvent() {
    const { toast } = useToast();
    const queryClient = useQueryClient();
    return useMutation({
      mutationFn: async (eventData: Event) => {
        const res = await apiFetch("/api/events", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(eventData),
        });
        return res.json();
      },
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: ["events"] });
        toast({
          title: "Success",
          description: "Event has been created successfully.",
        });
      },
      onError: (error: any) => {
        toast({
          title: "Error creating event",
          description: error.message,
          variant: "destructive",
        });
      },
    });
  },

  useCreateMultipleEvents() {
    const { toast } = useToast();
    const queryClient = useQueryClient();
    return useMutation({
      mutationFn: async (eventList: Event[]) => {
        const res = await apiFetch("/api/events/bulk", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(eventList),
        });
        return res.json();
      },
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: ["events"] });
        toast({
          title: "Success",
          description: "Events have been created successfully.",
        });
      },
      onError: (error: any) => {
        toast({
          title: "Error creating events",
          description: error.message,
          variant: "destructive",
        });
      },
    });
  },

  useUpdateEvent() {
    const { toast } = useToast();
    const queryClient = useQueryClient();
    return useMutation({
      mutationFn: async ({
        id,
        data,
      }: {
        id: string;
        data: Partial<Event>;
      }) => {
        const res = await apiFetch(`/api/events/${id}`, {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(data),
        });
        return res.json();
      },
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: ["events"] });
        toast({
          title: "Success",
          description: "Event has been updated successfully.",
        });
      },
      onError: (error: any) => {
        toast({
          title: "Error updating event",
          description: error.message,
          variant: "destructive",
        });
      },
    });
  },

  useDeleteEvent() {
    const { toast } = useToast();
    const queryClient = useQueryClient();
    return useMutation({
      mutationFn: async (id: string) => {
        const res = await apiFetch(`/api/events/${id}`, {
          method: "DELETE",
        });
        return res.json();
      },
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: ["events"] });
        toast({
          title: "Success",
          description: "Event has been deleted successfully.",
        });
      },
      onError: (error: any) => {
        toast({
          title: "Error deleting event",
          description: error.message,
          variant: "destructive",
        });
      },
    });
  },
};

export default EventsService;
