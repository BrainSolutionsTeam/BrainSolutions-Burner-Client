import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";

export interface Person {
  id?: string;
  name: string;
  email: string;
  [key: string]: any;
}

//  GET all people
export const usePeople = () => {
  return useQuery<Person[]>({
    queryKey: ["people"],
    queryFn: async () => {
      const res = await fetch("/api/people");
      return res.json();
    },
  });
};

//  GET person by ID
export const usePersonById = (id: string) => {
  return useQuery<Person>({
    queryKey: ["people", id],
    queryFn: async () => {
      const res = await fetch(`/api/people/${id}`);
      return res.json();
    },
    enabled: !!id,
  });
};

//  GET person by email
export const usePersonByEmail = (email: string) => {
  return useQuery<Person>({
    queryKey: ["people", "email", email],
    queryFn: async () => {
      const res = await fetch(`/api/people/email/${encodeURIComponent(email)}`);
      return res.json();
    },
    enabled: !!email,
  });
};

// CREATE one person
export const useCreatePerson = () => {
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
};

// CREATE multiple people
export const useCreateMultiplePeople = () => {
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
};

// UPDATE person
export const useUpdatePerson = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({ id, data }: { id: string; data: Partial<Person> }) => {
      const res = await fetch(`/api/people/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
      });
      return res.json();
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["people"] }),
  });
};

// DELETE person
export const useDeletePerson = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (id: string) => {
      const res = await fetch(`/api/people/${id}`, { method: "DELETE" });
      return res.json();
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["people"] }),
  });
};

// DELETE multiple people
export const useDeleteMultiplePeople = () => {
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
};
