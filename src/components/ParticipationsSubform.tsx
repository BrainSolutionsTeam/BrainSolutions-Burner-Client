import { useState, useEffect } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { MultiSelect } from "@/components/ui/multi-select";
import { useToast } from "@/hooks/use-toast";
import { Plus, Trash2, Loader2 } from "lucide-react";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from "@/components/ui/alert-dialog";

interface Participation {
  id: string;
  event_id: string;
  role: string[];
  status: string;
  event?: {
    name: string;
    year: number;
  };
}

interface ParticipationsSubformProps {
  personId: string;
  canEdit: boolean;
}

export const ParticipationsSubform = ({ personId, canEdit }: ParticipationsSubformProps) => {
  const { toast } = useToast();
  const [participations, setParticipations] = useState<Participation[]>([]);
  const [events, setEvents] = useState<any[]>([]);
  const [roles, setRoles] = useState<string[]>([]);
  const [statuses, setStatuses] = useState<string[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [showAddForm, setShowAddForm] = useState(false);
  const [newParticipation, setNewParticipation] = useState({
    event_id: "",
    role: [] as string[],
    status: "interested",
  });

  useEffect(() => {
    loadData();
  }, [personId]);

  const loadData = async () => {
    setLoading(true);
    try {
      // Load participations
      const { data: participationsData, error: participationsError } = await supabase
        .from("participations")
        .select(`
          id,
          event_id,
          role,
          status,
          events (
            name,
            year
          )
        `)
        .eq("person_id", personId);

      if (participationsError) throw participationsError;
      setParticipations(participationsData || []);

      // Load events
      const { data: eventsData } = await supabase
        .from("events")
        .select("id, name, year")
        .order("year", { ascending: false })
        .order("name");
      setEvents(eventsData || []);

      // Load roles
      const { data: rolesData } = await supabase
        .from("admin_lookups")
        .select("value")
        .eq("type", "participation_role")
        .eq("active", true);
      setRoles(rolesData?.map(r => r.value) || []);

      // Load statuses
      const { data: statusesData } = await supabase
        .from("admin_lookups")
        .select("value")
        .eq("type", "participation_status")
        .eq("active", true);
      setStatuses(statusesData?.map(s => s.value) || []);
    } catch (error: any) {
      toast({
        title: "Error loading participations",
        description: error.message,
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  const handleAdd = async () => {
    if (!newParticipation.event_id || newParticipation.role.length === 0) {
      toast({
        title: "Missing information",
        description: "Please select an event and at least one role",
        variant: "destructive",
      });
      return;
    }

    setSaving(true);
    try {
      const event = events.find(e => e.id === newParticipation.event_id);
      
      const { error } = await supabase.from("participations").insert({
        person_id: personId,
        event_id: newParticipation.event_id,
        role: newParticipation.role,
        status: newParticipation.status,
        year: event?.year || new Date().getFullYear(),
      });

      if (error) throw error;

      toast({
        title: "Success",
        description: "Participation added",
      });

      setNewParticipation({ event_id: "", role: [], status: "interested" });
      setShowAddForm(false);
      loadData();
    } catch (error: any) {
      toast({
        title: "Error adding participation",
        description: error.message,
        variant: "destructive",
      });
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id: string) => {
    try {
      const { error } = await supabase.from("participations").delete().eq("id", id);
      if (error) throw error;

      toast({
        title: "Success",
        description: "Participation deleted",
      });

      loadData();
    } catch (error: any) {
      toast({
        title: "Error deleting participation",
        description: error.message,
        variant: "destructive",
      });
    }
  };

  if (loading) {
    return (
      <Card>
        <CardHeader>
          <CardTitle>Event Participations</CardTitle>
        </CardHeader>
        <CardContent className="flex justify-center py-8">
          <Loader2 className="h-8 w-8 animate-spin" />
        </CardContent>
      </Card>
    );
  }

  return (
    <Card>
      <CardHeader className="flex flex-row items-center justify-between">
        <CardTitle>Event Participations</CardTitle>
        {canEdit && (
          <Button
            onClick={() => setShowAddForm(!showAddForm)}
            size="sm"
            variant="outline"
          >
            <Plus className="h-4 w-4 mr-2" />
            Add Participation
          </Button>
        )}
      </CardHeader>
      <CardContent className="space-y-4">
        {showAddForm && canEdit && (
          <div className="border rounded-lg p-4 space-y-4 bg-muted/50">
            <div className="space-y-2">
              <Label>Event</Label>
              <Select
                value={newParticipation.event_id}
                onValueChange={(v) => setNewParticipation({ ...newParticipation, event_id: v })}
              >
                <SelectTrigger>
                  <SelectValue placeholder="Select event" />
                </SelectTrigger>
                <SelectContent className="bg-popover z-50 max-h-[300px]">
                  {events.map((event) => (
                    <SelectItem key={event.id} value={event.id}>
                      {event.name} ({event.year})
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <Label>Roles</Label>
              <MultiSelect
                options={roles}
                selected={newParticipation.role}
                onChange={(values) => setNewParticipation({ ...newParticipation, role: values })}
                placeholder="Select roles"
              />
            </div>

            <div className="space-y-2">
              <Label>Status</Label>
              <Select
                value={newParticipation.status}
                onValueChange={(v) => setNewParticipation({ ...newParticipation, status: v })}
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent className="bg-popover z-50">
                  {statuses.map((status) => (
                    <SelectItem key={status} value={status}>
                      {status}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="flex gap-2">
              <Button onClick={handleAdd} disabled={saving}>
                {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : "Add"}
              </Button>
              <Button
                variant="outline"
                onClick={() => {
                  setShowAddForm(false);
                  setNewParticipation({ event_id: "", role: [], status: "interested" });
                }}
              >
                Cancel
              </Button>
            </div>
          </div>
        )}

        <div className="space-y-2">
          {participations.length === 0 ? (
            <p className="text-sm text-muted-foreground py-4 text-center">
              No participations recorded yet
            </p>
          ) : (
            participations.map((participation) => (
              <div
                key={participation.id}
                className="flex items-center justify-between border rounded-lg p-3 bg-background"
              >
                <div className="flex-1">
                  <div className="font-medium">
                    {participation.event?.name} ({participation.event?.year})
                  </div>
                  <div className="text-sm text-muted-foreground">
                    <span className="font-medium">Roles:</span> {participation.role.join(", ")}
                  </div>
                  <div className="text-sm text-muted-foreground">
                    <span className="font-medium">Status:</span> {participation.status}
                  </div>
                </div>
                {canEdit && (
                  <AlertDialog>
                    <AlertDialogTrigger asChild>
                      <Button variant="ghost" size="sm">
                        <Trash2 className="h-4 w-4 text-destructive" />
                      </Button>
                    </AlertDialogTrigger>
                    <AlertDialogContent>
                      <AlertDialogHeader>
                        <AlertDialogTitle>Delete Participation</AlertDialogTitle>
                        <AlertDialogDescription>
                          Are you sure you want to delete this participation record?
                        </AlertDialogDescription>
                      </AlertDialogHeader>
                      <AlertDialogFooter>
                        <AlertDialogCancel>Cancel</AlertDialogCancel>
                        <AlertDialogAction onClick={() => handleDelete(participation.id)}>
                          Delete
                        </AlertDialogAction>
                      </AlertDialogFooter>
                    </AlertDialogContent>
                  </AlertDialog>
                )}
              </div>
            ))
          )}
        </div>
      </CardContent>
    </Card>
  );
};
