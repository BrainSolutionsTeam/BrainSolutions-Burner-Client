import { useState, useEffect } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { MultiSelect } from "@/components/ui/multi-select";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { useToast } from "@/hooks/use-toast";
import { Plus, Trash2, Edit, Save, X } from "lucide-react";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from "@/components/ui/alert-dialog";

interface Participation {
  id: string;
  event_id: string;
  role: string[];
  status: string;
  notes: string;
  year: number;
  events?: {
    id: string;
    name: string;
    year: number;
  };
}

interface PersonParticipationsProps {
  personId: string;
  canEdit: boolean;
}

export const PersonParticipations = ({ personId, canEdit }: PersonParticipationsProps) => {
  const { toast } = useToast();
  const [participations, setParticipations] = useState<Participation[]>([]);
  const [events, setEvents] = useState<any[]>([]);
  const [roles, setRoles] = useState<string[]>([]);
  const [statuses, setStatuses] = useState<string[]>([]);
  const [loading, setLoading] = useState(true);
  const [showAddForm, setShowAddForm] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editForm, setEditForm] = useState<Participation | null>(null);
  const [newParticipation, setNewParticipation] = useState({
    event_id: "",
    role: [] as string[],
    status: "interested",
    notes: "",
  });

  useEffect(() => {
    loadData();
  }, [personId]);

  const loadData = async () => {
    setLoading(true);
    try {
      // Load participations with event details
      const { data: participationsData, error: participationsError } = await supabase
        .from("participations")
        .select("*, events(id, name, year)")
        .eq("person_id", personId)
        .order("year", { ascending: false });

      if (participationsError) {
        console.error("Error loading participations:", participationsError);
      }

      setParticipations(participationsData || []);

      // Load events
      const { data: eventsData } = await supabase
        .from("events")
        .select("*")
        .order("year", { ascending: false })
        .order("name");

      setEvents(eventsData || []);

      // Load roles and statuses from admin_lookups
      const { data: rolesData } = await supabase
        .from("admin_lookups")
        .select("value")
        .eq("type", "participation_role")
        .eq("active", true);

      setRoles(rolesData?.map(r => r.value) || []);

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
    if (!newParticipation.event_id) {
      toast({
        title: "Please select an event",
        variant: "destructive",
      });
      return;
    }

    try {
      const selectedEvent = events.find(e => e.id === newParticipation.event_id);
      
      const { error } = await supabase.from("participations").insert({
        person_id: personId,
        event_id: newParticipation.event_id,
        role: newParticipation.role,
        status: newParticipation.status,
        notes: newParticipation.notes,
        year: selectedEvent?.year || new Date().getFullYear(),
      });

      if (error) throw error;

      toast({ title: "Participation added successfully" });
      setShowAddForm(false);
      setNewParticipation({ event_id: "", role: [], status: "interested", notes: "" });
      loadData();
    } catch (error: any) {
      toast({
        title: "Error adding participation",
        description: error.message,
        variant: "destructive",
      });
    }
  };

  const handleEdit = (participation: Participation) => {
    setEditingId(participation.id);
    setEditForm({ ...participation });
  };

  const handleCancelEdit = () => {
    setEditingId(null);
    setEditForm(null);
  };

  const handleSaveEdit = async () => {
    if (!editForm) return;

    try {
      const { error } = await supabase
        .from("participations")
        .update({
          role: editForm.role,
          status: editForm.status,
          notes: editForm.notes,
        })
        .eq("id", editForm.id);

      if (error) throw error;

      toast({ title: "Participation updated successfully" });
      setEditingId(null);
      setEditForm(null);
      loadData();
    } catch (error: any) {
      toast({
        title: "Error updating participation",
        description: error.message,
        variant: "destructive",
      });
    }
  };

  const handleDelete = async (id: string) => {
    try {
      const { error } = await supabase.from("participations").delete().eq("id", id);
      if (error) throw error;

      toast({ title: "Participation deleted successfully" });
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
    return <div>Loading participations...</div>;
  }

  return (
    <Card>
      <CardHeader className="flex flex-row items-center justify-between">
        <CardTitle>Event Participations</CardTitle>
        {canEdit && (
          <Button onClick={() => setShowAddForm(!showAddForm)} size="sm">
            <Plus className="w-4 h-4 mr-2" />
            Add Participation
          </Button>
        )}
      </CardHeader>
      <CardContent className="space-y-4">
        {showAddForm && canEdit && (
          <div className="p-4 border rounded-lg space-y-4 bg-muted/50">
            <div className="space-y-2">
              <Label>Event</Label>
              <Select value={newParticipation.event_id} onValueChange={(v) => setNewParticipation({ ...newParticipation, event_id: v })}>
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
                onChange={(selected) => setNewParticipation({ ...newParticipation, role: selected })}
                placeholder="Select roles"
              />
            </div>

            <div className="space-y-2">
              <Label>Status</Label>
              <Select value={newParticipation.status} onValueChange={(v) => setNewParticipation({ ...newParticipation, status: v })}>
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

            <div className="space-y-2">
              <Label>Notes</Label>
              <Textarea
                value={newParticipation.notes}
                onChange={(e) => setNewParticipation({ ...newParticipation, notes: e.target.value })}
                placeholder="Optional notes"
              />
            </div>

            <div className="flex gap-2">
              <Button onClick={handleAdd}>Add</Button>
              <Button variant="outline" onClick={() => setShowAddForm(false)}>Cancel</Button>
            </div>
          </div>
        )}

        {participations.length === 0 && !showAddForm ? (
          <p className="text-muted-foreground text-center py-4">No participations yet</p>
        ) : (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Event (Year)</TableHead>
                <TableHead>Roles</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>Notes</TableHead>
                {canEdit && <TableHead className="w-[100px]">Actions</TableHead>}
              </TableRow>
            </TableHeader>
            <TableBody>
              {participations.map((participation) => (
                <TableRow key={participation.id}>
                  <TableCell>
                    {participation.events?.name || "Unknown Event"} ({participation.year})
                  </TableCell>
                  <TableCell>
                    {editingId === participation.id && editForm ? (
                      <MultiSelect
                        options={roles}
                        selected={editForm.role || []}
                        onChange={(selected) => setEditForm({ ...editForm, role: selected })}
                        placeholder="Select roles"
                      />
                    ) : (
                      participation.role?.length > 0 ? participation.role.join(", ") : "None"
                    )}
                  </TableCell>
                  <TableCell>
                    {editingId === participation.id && editForm ? (
                      <Select 
                        value={editForm.status} 
                        onValueChange={(v) => setEditForm({ ...editForm, status: v })}
                      >
                        <SelectTrigger className="w-full">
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
                    ) : (
                      participation.status
                    )}
                  </TableCell>
                  <TableCell>
                    {editingId === participation.id && editForm ? (
                      <Textarea
                        value={editForm.notes || ""}
                        onChange={(e) => setEditForm({ ...editForm, notes: e.target.value })}
                        placeholder="Notes"
                        className="min-h-[60px]"
                      />
                    ) : (
                      participation.notes || "-"
                    )}
                  </TableCell>
                  {canEdit && (
                    <TableCell>
                      {editingId === participation.id ? (
                        <div className="flex gap-1">
                          <Button size="sm" onClick={handleSaveEdit}>
                            <Save className="w-4 h-4" />
                          </Button>
                          <Button size="sm" variant="outline" onClick={handleCancelEdit}>
                            <X className="w-4 h-4" />
                          </Button>
                        </div>
                      ) : (
                        <div className="flex gap-1">
                          <Button 
                            size="sm" 
                            variant="outline" 
                            onClick={() => handleEdit(participation)}
                          >
                            <Edit className="w-4 h-4" />
                          </Button>
                          <AlertDialog>
                            <AlertDialogTrigger asChild>
                              <Button size="sm" variant="destructive">
                                <Trash2 className="w-4 h-4" />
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
                        </div>
                      )}
                    </TableCell>
                  )}
                </TableRow>
              ))}
            </TableBody>
          </Table>
        )}
      </CardContent>
    </Card>
  );
};
