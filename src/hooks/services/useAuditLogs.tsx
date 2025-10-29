import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";

export interface AuditLog {
  id?: string;
  userId: string;
  action: string;
  timestamp: string;
  [key: string]: any;
}

// GET all audit logs
export const useAuditLogs = () => {
  return useQuery<AuditLog[]>({
    queryKey: ["audit-logs"],
    queryFn: async () => {
      const res = await fetch("/api/audit-log");
      return res.json();
    },
  });
};

// CREATE one audit log
export const useCreateAuditLog = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (data: AuditLog) => {
      const res = await fetch("/api/audit-log", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
      });
      return res.json();
    },
    onSuccess: () =>
      queryClient.invalidateQueries({ queryKey: ["audit-logs"] }),
  });
};

// CREATE multiple audit logs
export const useCreateMultipleAuditLogs = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (logs: AuditLog[]) => {
      const res = await fetch("/api/audit-log/bulk", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(logs),
      });
      return res.json();
    },
    onSuccess: () =>
      queryClient.invalidateQueries({ queryKey: ["audit-logs"] }),
  });
};
