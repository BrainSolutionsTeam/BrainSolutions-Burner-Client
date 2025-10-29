import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";

export interface Person {
  id?: string;
  name: string;
  email: string;
  [key: string]: any;
}

const PeopleService = {
  usePeople() {
    return useQuery<Person[]>({
      queryKey: ["people"],
      queryFn: async () => {
        const res = await fetch("/api/people");
        return res.json();
      },
    });
  },

  usePersonById(id: string) {
    return useQuery<Person>({
      queryKey: ["people", id],
      queryFn: async () => {
        const res = await fetch(`/api/people/${id}`);
        return res.json();
      },
      enabled: !!id,
    });
  },

  usePersonByEmail(email: string) {
    return useQuery<Person>({
      queryKey: ["people", "email", email],
      queryFn: async () => {
        const res = await fetch(
          `/api/people/email/${encodeURIComponent(email)}`
        );
        return res.json();
      },
      enabled: !!email,
    });
  },

  useCreatePerson() {
    const queryClient = useQueryClient();
    return useMutation({
      mutationFn: async (data: Person) => {
        const res = await fetch("/api/people", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(data),
        });
        return res.json();
      },
      onSuccess: () => queryClient.invalidateQueries({ queryKey: ["people"] }),
    });
  },

  useCreateMultiplePeople() {
    const queryClient = useQueryClient();
    return useMutation({
      mutationFn: async (people: Person[]) => {
        const res = await fetch("/api/people/bulk", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(people),
        });
        return res.json();
      },
      onSuccess: () => queryClient.invalidateQueries({ queryKey: ["people"] }),
    });
  },

  useUpdatePerson() {
    const queryClient = useQueryClient();
    return useMutation({
      mutationFn: async ({
        id,
        data,
      }: {
        id: string;
        data: Partial<Person>;
      }) => {
        const res = await fetch(`/api/people/${id}`, {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(data),
        });
        return res.json();
      },
      onSuccess: () => queryClient.invalidateQueries({ queryKey: ["people"] }),
    });
  },

  useDeletePerson() {
    const queryClient = useQueryClient();
    return useMutation({
      mutationFn: async (id: string) => {
        const res = await fetch(`/api/people/${id}`, { method: "DELETE" });
        return res.json();
      },
      onSuccess: () => queryClient.invalidateQueries({ queryKey: ["people"] }),
    });
  },

  useDeleteMultiplePeople() {
    const queryClient = useQueryClient();
    return useMutation({
      mutationFn: async (ids: string[]) => {
        const res = await fetch("/api/people", {
          method: "DELETE",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ ids }),
        });
        return res.json();
      },
      onSuccess: () => queryClient.invalidateQueries({ queryKey: ["people"] }),
    });
  },
};

export default PeopleService;
