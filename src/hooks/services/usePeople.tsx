import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useToast } from "../use-toast";
import { PersonType } from "@/types/people";
import apiFetch from "@/lib/apiFetch";

export interface Person {
  id?: string;
  name: string;
  email: string;
  [key: string]: any;
}

const PeopleService = {
  usePeople() {
    return useQuery<PersonType[]>({
      queryKey: ["people"],
      queryFn: async () => {
        const res = await apiFetch("/api/people").then((res) => {
          console.log("Fetched people:", res);
          return res.json();
        });
        return res;
      },
    });
  },

  usePersonById(id: string) {
    return useQuery<PersonType>({
      queryKey: ["people", id],
      queryFn: async () => {
        const res = await apiFetch(`/api/people/${id}`);
        return res.json();
      },
      enabled: !!id,
    });
  },

  usePersonByEmail(email: string) {
    return useQuery<PersonType>({
      queryKey: ["people", "email", email],
      queryFn: async () => {
        const res = await apiFetch(
          `/api/people/email/${encodeURIComponent(email)}`
        );
        return res.json();
      },
      enabled: !!email,
    });
  },

  useCreatePerson() {
    const { toast } = useToast();
    const queryClient = useQueryClient();
    return useMutation({
      mutationFn: async (data: PersonType) => {
        const res = await apiFetch("/api/people", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(data),
        });
        return res.json();
      },
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: ["people"] });
        toast({
          title: "Success",
          description: "Person has been created successfully.",
        });
      },
      onError: (error: any) => {
        toast({
          title: "Error creating person",
          description: error.message,
          variant: "destructive",
        });
      },
    });
  },

  useCreateMultiplePeople() {
    const { toast } = useToast();
    const queryClient = useQueryClient();
    return useMutation({
      mutationFn: async (people: PersonType[]) => {
        const res = await apiFetch("/api/people/bulk", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(people),
        });
        return res.json();
      },
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: ["people"] });
        toast({
          title: "Success",
          description: "People have been created successfully.",
        });
      },
      onError: (error: any) => {
        toast({
          title: "Error creating people",
          description: error.message,
          variant: "destructive",
        });
      },
    });
  },

  useUpdatePerson() {
    const { toast } = useToast();
    const queryClient = useQueryClient();
    return useMutation({
      mutationFn: async ({
        id,
        data,
      }: {
        id: string;
        data: Partial<PersonType>;
      }) => {
        const res = await apiFetch(`/api/people/${id}`, {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(data),
        });
        return res.json();
      },
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: ["people"] });
        toast({
          title: "Success",
          description: "Person has been updated successfully.",
        });
      },
      onError: (error: any) => {
        toast({
          title: "Error updating person",
          description: error.message,
          variant: "destructive",
        });
      },
    });
  },

  useDeletePerson() {
    const { toast } = useToast();
    const queryClient = useQueryClient();
    return useMutation({
      mutationFn: async (id: string) => {
        const res = await apiFetch(`/api/people/${id}`, { method: "DELETE" });
        return res.json();
      },
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: ["people"] });
        toast({
          title: "Success",
          description: "Person has been deleted successfully.",
        });
      },
      onError: (error: any) => {
        toast({
          title: "Error deleting person",
          description: error.message,
          variant: "destructive",
        });
      },
    });
  },

  useDeleteMultiplePeople() {
    const { toast } = useToast();
    const queryClient = useQueryClient();
    return useMutation({
      mutationFn: async (ids: string[]) => {
        const res = await apiFetch("/api/people", {
          method: "DELETE",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ ids }),
        });
        return res.json();
      },
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: ["people"] });
        toast({
          title: "Success",
          description: "People have been deleted successfully.",
        });
      },
      onError: (error: any) => {
        toast({
          title: "Error deleting people",
          description: error.message,
          variant: "destructive",
        });
      },
    });
  },
};

export default PeopleService;
