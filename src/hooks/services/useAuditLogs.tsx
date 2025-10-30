import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useToast } from "../use-toast";
import apiFetch from "@/lib/apiFetch";

export interface AuditLog {
  id?: string;
  userId: string;
  action: string;
  timestamp: string;
  [key: string]: any;
}

const AuditLogsService = {
  useAuditLogs() {
    return useQuery<AuditLog[]>({
      queryKey: ["audit-logs"],
      queryFn: async () => {
        const res = await apiFetch("/api/audit-log");
        return res.json();
      },
    });
  },

  useCreateAuditLog() {
    const { toast } = useToast();
    const queryClient = useQueryClient();
    return useMutation({
      mutationFn: async (data: AuditLog) => {
        const res = await apiFetch("/api/audit-log", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(data),
        });
        return res.json();
      },
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: ["audit-logs"] });
        toast({
          title: "Success",
          description: "The audit log has been created successfully.",
        });
      },
      onError: (error: any) => {
        toast({
          title: "Error creating audit log",
          description: error.message,
          variant: "destructive",
        });
      },
    });
  },

  useCreateMultipleAuditLogs() {
    const { toast } = useToast();
    const queryClient = useQueryClient();
    return useMutation({
      mutationFn: async (logs: AuditLog[]) => {
        const res = await apiFetch("/api/audit-log/bulk", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(logs),
        });
        return res.json();
      },
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: ["audit-logs"] });
        toast({
          title: "Success",
          description: "Audit logs have been created successfully.",
        });
      },
      onError: (error: any) => {
        toast({
          title: "Error creating audit logs",
          description: error.message,
          variant: "destructive",
        });
      },
    });
  },
};

export default AuditLogsService;
