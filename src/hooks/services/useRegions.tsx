import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useToast } from "../use-toast";
import apiFetch from "@/lib/apiFetch";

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
        const res = await apiFetch("/api/regions");
        return res.json();
      },
    });
  },

  useRegionById(id: string) {
    return useQuery<Region>({
      queryKey: ["regions", id],
      queryFn: async () => {
        const res = await apiFetch(`/api/regions/${id}`);
        return res.json();
      },
      enabled: !!id,
    });
  },

  useCreateRegion() {
    const { toast } = useToast();
    const queryClient = useQueryClient();
    return useMutation({
      mutationFn: async (region: Region) => {
        const res = await apiFetch("/api/regions", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(region),
        });
        return res.json();
      },
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: ["regions"] });
        toast({
          title: "Success",
          description: "Region has been created successfully.",
        });
      },
      onError: (error: any) => {
        toast({
          title: "Error creating region",
          description: error.message,
          variant: "destructive",
        });
      },
    });
  },

  useUpdateRegion() {
    const { toast } = useToast();
    const queryClient = useQueryClient();
    return useMutation({
      mutationFn: async ({
        id,
        data,
      }: {
        id: string;
        data: Partial<Region>;
      }) => {
        const res = await apiFetch(`/api/regions/${id}`, {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(data),
        });
        return res.json();
      },
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: ["regions"] });
        toast({
          title: "Success",
          description: "Region has been updated successfully.",
        });
      },
      onError: (error: any) => {
        toast({
          title: "Error updating region",
          description: error.message,
          variant: "destructive",
        });
      },
    });
  },

  useDeleteRegion() {
    const { toast } = useToast();
    const queryClient = useQueryClient();
    return useMutation({
      mutationFn: async (id: string) => {
        const res = await apiFetch(`/api/regions/${id}`, {
          method: "DELETE",
        });
        return res.json();
      },
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: ["regions"] });
        toast({
          title: "Success",
          description: "Region has been deleted successfully.",
        });
      },
      onError: (error: any) => {
        toast({
          title: "Error deleting region",
          description: error.message,
          variant: "destructive",
        });
      },
    });
  },
};

export default RegionsService;
