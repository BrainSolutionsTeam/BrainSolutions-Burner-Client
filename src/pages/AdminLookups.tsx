import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "@/hooks/useAuth";
import { useUserRole } from "@/hooks/useUserRole";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useToast } from "@/hooks/use-toast";
import { ArrowLeft, Plus, Edit, Trash2, Loader2, Save, X } from "lucide-react";
import { Switch } from "@/components/ui/switch";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import AdminLookupsService from "@/hooks/services/useAdminLookups";

interface Lookup {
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
}

const lookupTypes = [
  { value: "gender" as const, label: "Gender" },
  { value: "pronoun" as const, label: "Pronoun" },
  { value: "event_type" as const, label: "Event Type" },
  { value: "event_status" as const, label: "Event Status" },
  { value: "community_role" as const, label: "Community Role" },
  { value: "interest" as const, label: "Interest" },
  { value: "participation_role" as const, label: "Participation Role" },
  { value: "participation_status" as const, label: "Participation Status" },
  { value: "skill" as const, label: "Skill" },
];

const AdminLookups = () => {
  const { user } = useAuth();
  const { isSuperAdmin, isRegionAdmin, loading: roleLoading } = useUserRole();
  const navigate = useNavigate();
  const { toast } = useToast();
  const [lookups, setLookups] = useState<Lookup[]>([]);
  const [loading, setLoading] = useState(true);
  const [filterType, setFilterType] = useState<string>("all");
  const [editingId, setEditingId] = useState<string | null>(null);
  const [isAdding, setIsAdding] = useState(false);
  const [formData, setFormData] = useState<{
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
  }>({
    type: "gender",
    value: "",
    active: true,
  });
  // Services to interact with admin lookups
  const {
    data: lookupsData,
    error: lookupsError,
    isLoading: lookupsLoading,
    refetch: reloadLookups,
  } = AdminLookupsService.useAdminLookups();
  const createLookups = AdminLookupsService.useCreateAdminLookup();
  const updateLookups = AdminLookupsService.useUpdateAdminLookup();
  const deleteLookups = AdminLookupsService.useDeleteAdminLookup();

  useEffect(() => {
    // Wait for roles to load before checking permissions
    if (roleLoading) return;

    if (!isSuperAdmin && !isRegionAdmin) {
      navigate("/");
      return;
    }
  }, [isSuperAdmin, isRegionAdmin, roleLoading, navigate]);

  useEffect(() => {
    // if no user
    if (!user) {
      navigate("/auth");
      return;
    }
    // Look ups error handling
    if (lookupsError) {
      setLoading(lookupsLoading);
      toast({
        title: "Error loading lookups",
        description: lookupsError.message,
        variant: "destructive",
      });
    } else {
      setLookups(lookupsData);
    }
    return;
  }, [lookupsData, lookupsError, lookupsLoading, toast]);

  useEffect(() => {
    // Set loading state
  }, [lookupsError, toast, lookupsLoading]);

  const handleAdd = async () => {
    if (!formData.value.trim()) {
      toast({
        title: "Validation Error",
        description: "Value is required",
        variant: "destructive",
      });
      return;
    }

    createLookups.mutateAsync(formData, {
      onSuccess: () => {
        setFormData({ type: "gender", value: "", active: true });
        setIsAdding(false);
      },
    });
  };

  const handleUpdate = async (id: string, updates: Partial<Lookup>) => {
    updateLookups.mutateAsync(
      { id, data: updates },
      {
        onSuccess: () => {
          setEditingId(null);
          reloadLookups();
        },
      }
    );
  };

  const handleDelete = async (id: string) => {
    deleteLookups.mutateAsync(id, {
      onSuccess: () => {
        reloadLookups();
      },
    });
  };

  const filteredLookups =
    filterType === "all"
      ? lookups
      : lookups.filter((l) => l.type === filterType);

  const groupedLookups = filteredLookups.reduce((acc, lookup) => {
    if (!acc[lookup.type]) {
      acc[lookup.type] = [];
    }
    acc[lookup.type].push(lookup);
    return acc;
  }, {} as Record<string, Lookup[]>);

  if (roleLoading || loading) {
    return (
      <div className="flex min-h-screen items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  if (!isSuperAdmin && !isRegionAdmin) {
    return null;
  }

  return (
    <div
      className="min-h-screen"
      style={{ background: "var(--gradient-subtle)" }}
    >
      <header className="border-b bg-card/50 backdrop-blur-sm sticky top-0 z-50">
        <div className="container mx-auto flex h-16 items-center justify-between px-4">
          <div className="flex items-center gap-4">
            <Button variant="ghost" size="sm" onClick={() => navigate("/")}>
              <ArrowLeft className="h-4 w-4 mr-2" />
              Back
            </Button>
            <h1 className="text-xl font-bold">Manage Dropdown Values</h1>
          </div>
          <Button onClick={() => setIsAdding(true)} disabled={isAdding}>
            <Plus className="h-4 w-4 mr-2" />
            Add Value
          </Button>
        </div>
      </header>

      <main className="container mx-auto p-6 max-w-6xl space-y-6">
        {/* Add New Lookup */}
        {isAdding && (
          <Card>
            <CardHeader>
              <CardTitle>Add New Lookup Value</CardTitle>
              <CardDescription>Create a new dropdown option</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div className="space-y-2">
                  <Label>Type</Label>
                  <Select
                    value={formData.type}
                    onValueChange={(v) =>
                      setFormData({
                        ...formData,
                        type: v as typeof formData.type,
                      })
                    }
                  >
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {lookupTypes.map((type) => (
                        <SelectItem key={type.value} value={type.value}>
                          {type.label}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                <div className="space-y-2">
                  <Label>Value</Label>
                  <Input
                    value={formData.value}
                    onChange={(e) =>
                      setFormData({ ...formData, value: e.target.value })
                    }
                    placeholder="Enter value"
                  />
                </div>

                <div className="space-y-2">
                  <Label>Active</Label>
                  <div className="flex items-center space-x-2 h-10">
                    <Switch
                      checked={formData.active}
                      onCheckedChange={(checked) =>
                        setFormData({ ...formData, active: checked })
                      }
                    />
                    <span className="text-sm">
                      {formData.active ? "Yes" : "No"}
                    </span>
                  </div>
                </div>
              </div>

              <div className="flex gap-2 mt-4">
                <Button onClick={handleAdd}>
                  <Save className="h-4 w-4 mr-2" />
                  Save
                </Button>
                <Button
                  variant="outline"
                  onClick={() => {
                    setIsAdding(false);
                    setFormData({ type: "gender", value: "", active: true });
                  }}
                >
                  <X className="h-4 w-4 mr-2" />
                  Cancel
                </Button>
              </div>
            </CardContent>
          </Card>
        )}

        {/* Filter */}
        <Card>
          <CardHeader>
            <CardTitle>Filter by Type</CardTitle>
          </CardHeader>
          <CardContent>
            <Select value={filterType} onValueChange={setFilterType}>
              <SelectTrigger className="max-w-xs">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Types</SelectItem>
                {lookupTypes.map((type) => (
                  <SelectItem key={type.value} value={type.value}>
                    {type.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </CardContent>
        </Card>

        {/* Lookups List */}
        {loading ? (
          <div className="flex justify-center py-12">
            <Loader2 className="h-8 w-8 animate-spin text-primary" />
          </div>
        ) : (
          <div className="space-y-6">
            {Object.entries(groupedLookups).map(([type, items]) => (
              <Card key={type}>
                <CardHeader>
                  <CardTitle className="capitalize">
                    {lookupTypes.find((t) => t.value === type)?.label || type}
                  </CardTitle>
                  <CardDescription>
                    {items.length} value{items.length !== 1 ? "s" : ""}
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="space-y-2">
                    {items.map((lookup) => (
                      <div
                        key={lookup.id}
                        className="flex items-center justify-between p-3 border rounded-lg hover:bg-accent/50 transition-colors"
                      >
                        {editingId === lookup.id ? (
                          <div className="flex-1 flex items-center gap-2">
                            <Input
                              value={lookup.value}
                              onChange={(e) => {
                                const updated = lookups.map((l) =>
                                  l.id === lookup.id
                                    ? { ...l, value: e.target.value }
                                    : l
                                );
                                setLookups(updated);
                              }}
                              className="max-w-xs"
                            />
                            <Button
                              size="sm"
                              onClick={() =>
                                handleUpdate(lookup.id, { value: lookup.value })
                              }
                            >
                              <Save className="h-4 w-4" />
                            </Button>
                            <Button
                              size="sm"
                              variant="outline"
                              onClick={() => {
                                setEditingId(null);
                                reloadLookups();
                              }}
                            >
                              <X className="h-4 w-4" />
                            </Button>
                          </div>
                        ) : (
                          <>
                            <div className="flex items-center gap-4 flex-1">
                              <span className="font-medium">
                                {lookup.value}
                              </span>
                              <div className="flex items-center gap-2">
                                <Switch
                                  checked={lookup.active}
                                  onCheckedChange={(checked) =>
                                    handleUpdate(lookup.id, { active: checked })
                                  }
                                />
                                <span className="text-xs text-muted-foreground">
                                  {lookup.active ? "Active" : "Inactive"}
                                </span>
                              </div>
                            </div>
                            <div className="flex gap-2">
                              <Button
                                size="sm"
                                variant="outline"
                                onClick={() => setEditingId(lookup.id)}
                              >
                                <Edit className="h-4 w-4" />
                              </Button>
                              <AlertDialog>
                                <AlertDialogTrigger asChild>
                                  <Button size="sm" variant="destructive">
                                    <Trash2 className="h-4 w-4" />
                                  </Button>
                                </AlertDialogTrigger>
                                <AlertDialogContent>
                                  <AlertDialogHeader>
                                    <AlertDialogTitle>
                                      Delete Lookup Value?
                                    </AlertDialogTitle>
                                    <AlertDialogDescription>
                                      This will permanently delete "
                                      {lookup.value}". This action cannot be
                                      undone.
                                    </AlertDialogDescription>
                                  </AlertDialogHeader>
                                  <AlertDialogFooter>
                                    <AlertDialogCancel>
                                      Cancel
                                    </AlertDialogCancel>
                                    <AlertDialogAction
                                      onClick={() => handleDelete(lookup.id)}
                                    >
                                      Delete
                                    </AlertDialogAction>
                                  </AlertDialogFooter>
                                </AlertDialogContent>
                              </AlertDialog>
                            </div>
                          </>
                        )}
                      </div>
                    ))}
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        )}
      </main>
    </div>
  );
};

export default AdminLookups;
