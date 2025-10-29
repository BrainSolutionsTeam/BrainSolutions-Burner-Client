import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";

export interface Participation {
  id?: string;
  personId: string;
  eventId: string;
  [key: string]: any;
}

// GET all participations
export const useParticipations = () => {
  return useQuery<Participation[]>({
    queryKey: ["participations"],
    queryFn: async () => {
      const res = await fetch("/api/participations");
      return res.json();
    },
  });
};

// GET participations by person ID
export const useParticipationsByPersonId = (personId: string) => {
  return useQuery<Participation[]>({
    queryKey: ["participations", "person", personId],
    queryFn: async () => {
      const res = await fetch(`/api/participations/person/${personId}`);
      return res.json();
    },
    enabled: !!personId,
  });
};

// GET participations by event ID
export const useParticipationsByEventId = (eventId: string) => {
  return useQuery<Participation[]>({
    queryKey: ["participations", "event", eventId],
    queryFn: async () => {
      const res = await fetch(`/api/participations/event/${eventId}`);
      return res.json();
    },
    enabled: !!eventId,
  });
};

// CREATE a participation
export const useCreateParticipation = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (data: Participation) => {
      const res = await fetch("/api/participations", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
      });
      return res.json();
    },
    onSuccess: () =>
      queryClient.invalidateQueries({ queryKey: ["participations"] }),
  });
};

// UPDATE participation
export const useUpdateParticipation = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({
      id,
      data,
    }: {
      id: string;
      data: Partial<Participation>;
    }) => {
      const res = await fetch(`/api/participations/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
      });
      return res.json();
    },
    onSuccess: () =>
      queryClient.invalidateQueries({ queryKey: ["participations"] }),
  });
};

// DELETE participation
export const useDeleteParticipation = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (id: string) => {
      const res = await fetch(`/api/participations/${id}`, {
        method: "DELETE",
      });
      return res.json();
    },
    onSuccess: () =>
      queryClient.invalidateQueries({ queryKey: ["participations"] }),
  });
};
