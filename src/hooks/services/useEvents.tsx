import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";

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
        const res = await fetch("/api/events");
        return res.json();
      },
    });
  },

  useEventById(id: string) {
    return useQuery<Event>({
      queryKey: ["events", id],
      queryFn: async () => {
        const res = await fetch(`/api/events/${id}`);
        return res.json();
      },
      enabled: !!id,
    });
  },

  useEventSearch(name: string, year: number) {
    return useQuery<Event[]>({
      queryKey: ["events", "search", name, year],
      queryFn: async () => {
        const res = await fetch(
          `/api/events/search/${encodeURIComponent(name)}/${year}`
        );
        return res.json();
      },
      enabled: !!name && !!year,
    });
  },

  useCreateEvent() {
    const queryClient = useQueryClient();
    return useMutation({
      mutationFn: async (eventData: Event) => {
        const res = await fetch("/api/events", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(eventData),
        });
        return res.json();
      },
      onSuccess: () => queryClient.invalidateQueries({ queryKey: ["events"] }),
    });
  },

  useCreateMultipleEvents() {
    const queryClient = useQueryClient();
    return useMutation({
      mutationFn: async (eventList: Event[]) => {
        const res = await fetch("/api/events/bulk", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(eventList),
        });
        return res.json();
      },
      onSuccess: () => queryClient.invalidateQueries({ queryKey: ["events"] }),
    });
  },

  useUpdateEvent() {
    const queryClient = useQueryClient();
    return useMutation({
      mutationFn: async ({
        id,
        data,
      }: {
        id: string;
        data: Partial<Event>;
      }) => {
        const res = await fetch(`/api/events/${id}`, {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(data),
        });
        return res.json();
      },
      onSuccess: () => queryClient.invalidateQueries({ queryKey: ["events"] }),
    });
  },

  useDeleteEvent() {
    const queryClient = useQueryClient();
    return useMutation({
      mutationFn: async (id: string) => {
        const res = await fetch(`/api/events/${id}`, {
          method: "DELETE",
        });
        return res.json();
      },
      onSuccess: () => queryClient.invalidateQueries({ queryKey: ["events"] }),
    });
  },
};

export default EventsService;
