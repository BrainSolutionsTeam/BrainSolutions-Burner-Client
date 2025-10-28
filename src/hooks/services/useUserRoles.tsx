import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";

export interface UserRole {
  id?: string;
  userId: string;
  role: string;
  [key: string]: any;
}

// GET all user roles
export const useUserRoles = () => {
  return useQuery<UserRole[]>({
    queryKey: ["user-roles"],
    queryFn: async () => {
      const res = await fetch("/api/user-roles");
      return res.json();
    },
  });
};

// GET user roles by user ID
export const useUserRolesByUserId = (userId: string) => {
  return useQuery<UserRole[]>({
    queryKey: ["user-roles", "user", userId],
    queryFn: async () => {
      const res = await fetch(`/api/user-roles/user/${userId}`);
      return res.json();
    },
    enabled: !!userId,
  });
};

// CREATE user role
export const useCreateUserRole = () => {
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
};

// UPDATE user role
export const useUpdateUserRole = () => {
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
};

// DELETE user role
export const useDeleteUserRole = () => {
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
};
