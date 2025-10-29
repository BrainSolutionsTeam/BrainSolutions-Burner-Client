import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";

export interface Region {
  id?: string;
  name: string;
  [key: string]: any;
}

const RegionsService = {
  useRegions() {
    return useQuery<Region[]>({
      queryKey: ["regions"],
      queryFn: async () => {
        const res = await fetch("/api/regions");
        return res.json();
      },
    });
  },

  useRegionById(id: string) {
    return useQuery<Region>({
      queryKey: ["regions", id],
      queryFn: async () => {
        const res = await fetch(`/api/regions/${id}`);
        return res.json();
      },
      enabled: !!id,
    });
  },

  useCreateRegion() {
    const queryClient = useQueryClient();
    return useMutation({
      mutationFn: async (region: Region) => {
        const res = await fetch("/api/regions", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(region),
        });
        return res.json();
      },
      onSuccess: () => queryClient.invalidateQueries({ queryKey: ["regions"] }),
    });
  },

  useUpdateRegion() {
    const queryClient = useQueryClient();
    return useMutation({
      mutationFn: async ({
        id,
        data,
      }: {
        id: string;
        data: Partial<Region>;
      }) => {
        const res = await fetch(`/api/regions/${id}`, {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(data),
        });
        return res.json();
      },
      onSuccess: () => queryClient.invalidateQueries({ queryKey: ["regions"] }),
    });
  },

  useDeleteRegion() {
    const queryClient = useQueryClient();
    return useMutation({
      mutationFn: async (id: string) => {
        const res = await fetch(`/api/regions/${id}`, {
          method: "DELETE",
        });
        return res.json();
      },
      onSuccess: () => queryClient.invalidateQueries({ queryKey: ["regions"] }),
    });
  },
};

export default RegionsService;
