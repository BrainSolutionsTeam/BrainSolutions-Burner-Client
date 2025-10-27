import { useState, useEffect } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "./useAuth";

export type UserRole = "super_admin" | "region_admin" | "user" | null;

interface UserRoleData {
  role: UserRole;
  region_id: string | null;
}

export const useUserRole = () => {
  const { user } = useAuth();
  const [roleData, setRoleData] = useState<UserRoleData>({ role: null, region_id: null });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!user) {
      setRoleData({ role: null, region_id: null });
      setLoading(false);
      return;
    }

    const fetchUserRole = async () => {
      try {
        const { data, error } = await supabase
          .from("user_roles")
          .select("role, region_id")
          .eq("user_id", user.id)
          .order("role", { ascending: true }) // super_admin comes first
          .limit(1)
          .single();

        if (error) {
          console.error("Error fetching user role:", error);
          setRoleData({ role: "user", region_id: null }); // Default to user role
        } else if (data) {
          setRoleData({ role: data.role as UserRole, region_id: data.region_id });
        } else {
          setRoleData({ role: "user", region_id: null });
        }
      } catch (error) {
        console.error("Error in fetchUserRole:", error);
        setRoleData({ role: "user", region_id: null });
      } finally {
        setLoading(false);
      }
    };

    fetchUserRole();
  }, [user]);

  return { 
    ...roleData, 
    loading,
    isSuperAdmin: roleData.role === "super_admin",
    isRegionAdmin: roleData.role === "region_admin",
    isUser: roleData.role === "user" || roleData.role === null,
  };
};