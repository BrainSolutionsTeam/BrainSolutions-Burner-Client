import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";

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
        const res = await fetch("/api/user-roles");
        return res.json();
      },
    });
  },

  useUserRolesByUserId(userId: string) {
    return useQuery<UserRole[]>({
      queryKey: ["user-roles", "user", userId],
      queryFn: async () => {
        const res = await fetch(`/api/user-roles/user/${userId}`);
        return res.json();
      },
      enabled: !!userId,
    });
  },

  useCreateUserRole() {
    const queryClient = useQueryClient();
    return useMutation({
      mutationFn: async (data: UserRole) => {
        const res = await fetch("/api/user-roles", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(data),
        });
        return res.json();
      },
      onSuccess: () =>
        queryClient.invalidateQueries({ queryKey: ["user-roles"] }),
    });
  },

  useUpdateUserRole() {
    const queryClient = useQueryClient();
    return useMutation({
      mutationFn: async ({
        id,
        data,
      }: {
        id: string;
        data: Partial<UserRole>;
      }) => {
        const res = await fetch(`/api/user-roles/${id}`, {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(data),
        });
        return res.json();
      },
      onSuccess: () =>
        queryClient.invalidateQueries({ queryKey: ["user-roles"] }),
    });
  },

  useDeleteUserRole() {
    const queryClient = useQueryClient();
    return useMutation({
      mutationFn: async (id: string) => {
        const res = await fetch(`/api/user-roles/${id}`, {
          method: "DELETE",
        });
        return res.json();
      },
      onSuccess: () =>
        queryClient.invalidateQueries({ queryKey: ["user-roles"] }),
    });
  },
};

export default UserRolesService;
