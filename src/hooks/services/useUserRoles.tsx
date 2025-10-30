import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useToast } from "../use-toast";
import apiFetch from "@/lib/apiFetch";

export interface UserRole {
  id?: string;
  userId: string;
  role: string;
  [key: string]: any;
}

const UserRolesService = {
  useUserRoles() {
    return useQuery<UserRole[]>({
      queryKey: ["user-roles"],
      queryFn: async () => {
        const res = await apiFetch("/api/user-roles");
        return res.json();
      },
    });
  },

  useUserRolesByUserId(userId: string) {
    return useQuery<UserRole[]>({
      queryKey: ["user-roles", "user", userId],
      queryFn: async () => {
        const res = await apiFetch(`/api/user-roles/user/${userId}`);
        return res.json();
      },
      enabled: !!userId,
    });
  },

  useCreateUserRole() {
    const { toast } = useToast();
    const queryClient = useQueryClient();
    return useMutation({
      mutationFn: async (data: UserRole) => {
        const res = await apiFetch("/api/user-roles", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(data),
        });
        return res.json();
      },
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: ["user-roles"] });
        toast({
          title: "Success",
          description: "User role has been created successfully.",
        });
      },
      onError: (error: any) => {
        toast({
          title: "Error creating user role",
          description: error.message,
          variant: "destructive",
        });
      },
    });
  },

  useUpdateUserRole() {
    const { toast } = useToast();
    const queryClient = useQueryClient();
    return useMutation({
      mutationFn: async ({
        id,
        data,
      }: {
        id: string;
        data: Partial<UserRole>;
      }) => {
        const res = await apiFetch(`/api/user-roles/${id}`, {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(data),
        });
        return res.json();
      },
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: ["user-roles"] });
        toast({
          title: "Success",
          description: "User role has been updated successfully.",
        });
      },
      onError: (error: any) => {
        toast({
          title: "Error updating user role",
          description: error.message,
          variant: "destructive",
        });
      },
    });
  },

  useDeleteUserRole() {
    const { toast } = useToast();
    const queryClient = useQueryClient();
    return useMutation({
      mutationFn: async (id: string) => {
        const res = await apiFetch(`/api/user-roles/${id}`, {
          method: "DELETE",
        });
        return res.json();
      },
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: ["user-roles"] });
        toast({
          title: "Success",
          description: "User role has been deleted successfully.",
        });
      },
      onError: (error: any) => {
        toast({
          title: "Error deleting user role",
          description: error.message,
          variant: "destructive",
        });
      },
    });
  },
};

export default UserRolesService;
