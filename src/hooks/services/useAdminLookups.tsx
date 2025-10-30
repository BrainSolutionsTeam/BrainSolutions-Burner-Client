import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useToast } from "../use-toast";
import apiFetch from "@/lib/apiFetch";

export interface AdminLookup {
  id: string;
  type:
    | "gender"
    | "event_type"
    | "event_status"
    | "community_role"
    | "interest"
    | "participation_role"
    | "participation_status"
    | "skill"
    | "pronoun";
  value: string;
  active: boolean;
  created_at: string;
  updated_at: string;
  [key: string]: any;
}

const AdminLookupsService = {
  // GET all lookups
  useAdminLookups() {
    return useQuery<AdminLookup[]>({
      queryKey: ["admin-lookups"],
      queryFn: async () => {
        const res = await apiFetch("/api/admin-lookups");
        return res.json();
      },
    });
  },

  // GET lookups by type
  useAdminLookupsByType(type: string) {
    return useQuery<AdminLookup[]>({
      queryKey: ["admin-lookups", "type", type],
      queryFn: async () => {
        const res = await apiFetch(
          `/api/admin-lookups/type/${encodeURIComponent(type)}`
        );
        return res.json();
      },
      enabled: !!type,
    });
  },

  // CREATE a lookup
  useCreateAdminLookup() {
    const queryClient = useQueryClient();
    const { toast } = useToast();
    return useMutation<
      any,
      Error,
      Pick<AdminLookup, "type" | "value" | "active">
    >({
      mutationFn: async (data: AdminLookup) => {
        const res = await apiFetch("/api/admin-lookups", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(data),
        });
        return res.json();
      },
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: ["admin-lookups"] });
        toast({
          title: "Success",
          description: "Lookup created successfully",
        });
      },
      onError: (error: any) => {
        toast({
          title: "Error adding lookup",
          description: error.message,
          variant: "destructive",
        });
      },
    });
  },

  // UPDATE a lookup
  useUpdateAdminLookup() {
    const { toast } = useToast();
    const queryClient = useQueryClient();
    return useMutation({
      mutationFn: async ({
        id,
        data,
      }: {
        id: string;
        data: Partial<AdminLookup>;
      }) => {
        const res = await apiFetch(`/api/admin-lookups/${id}`, {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(data),
        });
        return res.json();
      },
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: ["admin-lookups"] });
        toast({ title: "Lookup value updated successfully" });
      },
      onError: (error: any) => {
        toast({
          title: "Error updating lookup",
          description: error.message,
          variant: "destructive",
        });
      },
    });
  },

  // DELETE a lookup
  useDeleteAdminLookup() {
    const { toast } = useToast();
    const queryClient = useQueryClient();
    return useMutation({
      mutationFn: async (id: string) => {
        const res = await apiFetch(`/api/admin-lookups/${id}`, {
          method: "DELETE",
        });
        return res.json();
      },
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: ["admin-lookups"] });
        toast({ title: "Lookup deleted successfully" });
      },
      onError: (error: any) => {
        toast({
          title: "Error deleting lookup",
          description: error.message,
          variant: "destructive",
        });
      },
    });
  },
};

export default AdminLookupsService;
