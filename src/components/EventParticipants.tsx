import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { useToast } from "@/hooks/use-toast";
import { Loader2 } from "lucide-react";
import { useNavigate } from "react-router-dom";

interface EventParticipant {
  id: string;
  person_id: string;
  role: string[];
  status: string;
  notes: string | null;
  people: {
    id: string;
    first_name: string | null;
    last_name: string | null;
    display_name: string | null;
    email: string | null;
  } | null;
}

interface EventParticipantsProps {
  eventId: string;
}

export function EventParticipants({ eventId }: EventParticipantsProps) {
  const [participants, setParticipants] = useState<EventParticipant[]>([]);
  const [loading, setLoading] = useState(true);
  const { toast } = useToast();
  const navigate = useNavigate();

  useEffect(() => {
    loadParticipants();
  }, [eventId]);

  const loadParticipants = async () => {
    try {
      setLoading(true);
      const { data, error } = await supabase
        .from("participations")
        .select(`
          id,
          person_id,
          role,
          status,
          notes,
          people (
            id,
            first_name,
            last_name,
            display_name,
            email
          )
        `)
        .eq("event_id", eventId)
        .order("created_at", { ascending: false });

      if (error) throw error;
      setParticipants(data || []);
    } catch (error) {
      console.error("Error loading participants:", error);
      toast({
        title: "Error",
        description: "Failed to load event participants",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  const getDisplayName = (participant: EventParticipant) => {
    if (!participant.people) return "Unknown";
    const { first_name, last_name, display_name, email } = participant.people;
    return display_name || `${first_name || ""} ${last_name || ""}`.trim() || email || "Unknown";
  };

  const handleRowClick = (personId: string) => {
    navigate(`/people/${personId}`);
  };

  if (loading) {
    return (
      <Card>
        <CardHeader>
          <CardTitle>Event Participants</CardTitle>
        </CardHeader>
        <CardContent className="flex justify-center py-8">
          <Loader2 className="h-8 w-8 animate-spin" />
        </CardContent>
      </Card>
    );
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>Event Participants ({participants.length})</CardTitle>
      </CardHeader>
      <CardContent>
        {participants.length === 0 ? (
          <p className="text-center text-muted-foreground py-8">
            No participants registered for this event yet.
          </p>
        ) : (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Name</TableHead>
                <TableHead>Roles</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>Notes</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {participants.map((participant) => (
                <TableRow 
                  key={participant.id}
                  className="cursor-pointer hover:bg-muted/50"
                  onClick={() => handleRowClick(participant.person_id)}
                >
                  <TableCell className="font-medium">
                    {getDisplayName(participant)}
                  </TableCell>
                  <TableCell>
                    <div className="flex gap-1 flex-wrap">
                      {participant.role?.map((r, idx) => (
                        <Badge key={idx} variant="secondary">
                          {r}
                        </Badge>
                      ))}
                    </div>
                  </TableCell>
                  <TableCell>
                    <Badge variant="outline">{participant.status}</Badge>
                  </TableCell>
                  <TableCell className="max-w-xs truncate">
                    {participant.notes || "-"}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        )}
      </CardContent>
    </Card>
  );
}
