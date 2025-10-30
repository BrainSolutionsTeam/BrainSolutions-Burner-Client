import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useToast } from "../use-toast";
import apiFetch from "@/lib/apiFetch";

export interface Participation {
  id?: string;
  personId: string;
  eventId: string;
  [key: string]: any;
}

const ParticipationsService = {
  useParticipations() {
    return useQuery<Participation[]>({
      queryKey: ["participations"],
      queryFn: async () => {
        const res = await apiFetch("/api/participations");
        return res.json();
      },
    });
  },

  useParticipationsByPersonId(personId: string) {
    return useQuery<Participation[]>({
      queryKey: ["participations", "person", personId],
      queryFn: async () => {
        const res = await apiFetch(`/api/participations/person/${personId}`);
        return res.json();
      },
      enabled: !!personId,
    });
  },

  useParticipationsByEventId(eventId: string) {
    return useQuery<Participation[]>({
      queryKey: ["participations", "event", eventId],
      queryFn: async () => {
        const res = await apiFetch(`/api/participations/event/${eventId}`);
        return res.json();
      },
      enabled: !!eventId,
    });
  },

  useCreateParticipation() {
    const { toast } = useToast();
    const queryClient = useQueryClient();
    return useMutation({
      mutationFn: async (data: Participation) => {
        const res = await apiFetch("/api/participations", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(data),
        });
        return res.json();
      },
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: ["participations"] });
        toast({
          title: "Success",
          description: "Participation has been created successfully.",
        });
      },
      onError: (error: any) => {
        toast({
          title: "Error creating participation",
          description: error.message,
          variant: "destructive",
        });
      },
    });
  },

  useUpdateParticipation() {
    const { toast } = useToast();
    const queryClient = useQueryClient();
    return useMutation({
      mutationFn: async ({
        id,
        data,
      }: {
        id: string;
        data: Partial<Participation>;
      }) => {
        const res = await apiFetch(`/api/participations/${id}`, {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(data),
        });
        return res.json();
      },
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: ["participations"] });
        toast({
          title: "Success",
          description: "Participation has been updated successfully.",
        });
      },
      onError: (error: any) => {
        toast({
          title: "Error updating participation",
          description: error.message,
          variant: "destructive",
        });
      },
    });
  },

  useDeleteParticipation() {
    const { toast } = useToast();
    const queryClient = useQueryClient();
    return useMutation({
      mutationFn: async (id: string) => {
        const res = await apiFetch(`/api/participations/${id}`, {
          method: "DELETE",
        });
        return res.json();
      },
      onSuccess: () => {
        toast({
          title: "Success",
          description: "Participation has been deleted successfully.",
        });
      },
      onError: (error: any) => {
        toast({
          title: "Error deleting participation",
          description: error.message,
          variant: "destructive",
        });
      },
      onSettled: () =>
        queryClient.invalidateQueries({ queryKey: ["participations"] }),
    });
  },
};

export default ParticipationsService;
