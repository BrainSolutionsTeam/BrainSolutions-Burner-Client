import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";

export interface AdminLookup {
  id?: string;
  type: string;
  name: string;
  [key: string]: any;
}

// GET all lookups
export const useAdminLookups = () => {
  return useQuery<AdminLookup[]>({
    queryKey: ["admin-lookups"],
    queryFn: async () => {
      const res = await fetch("/api/admin-lookups");
      return res.json();
    },
  });
};

// GET lookups by type
export const useAdminLookupsByType = (type: string) => {
  return useQuery<AdminLookup[]>({
    queryKey: ["admin-lookups", "type", type],
    queryFn: async () => {
      const res = await fetch(
        `/api/admin-lookups/type/${encodeURIComponent(type)}`
      );
      return res.json();
    },
    enabled: !!type,
  });
};

// CREATE a lookup
export const useCreateAdminLookup = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (data: AdminLookup) => {
      const res = await fetch("/api/admin-lookups", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
      });
      return res.json();
    },
    onSuccess: () =>
      queryClient.invalidateQueries({ queryKey: ["admin-lookups"] }),
  });
};

// UPDATE a lookup
export const useUpdateAdminLookup = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({
      id,
      data,
    }: {
      id: string;
      data: Partial<AdminLookup>;
    }) => {
      const res = await fetch(`/api/admin-lookups/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
      });
      return res.json();
    },
    onSuccess: () =>
      queryClient.invalidateQueries({ queryKey: ["admin-lookups"] }),
  });
};

// DELETE a lookup
export const useDeleteAdminLookup = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (id: string) => {
      const res = await fetch(`/api/admin-lookups/${id}`, {
        method: "DELETE",
      });
      return res.json();
    },
    onSuccess: () =>
      queryClient.invalidateQueries({ queryKey: ["admin-lookups"] }),
  });
};
