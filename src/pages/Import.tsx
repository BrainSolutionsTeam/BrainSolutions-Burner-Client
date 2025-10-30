import { useState } from "react";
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
import {
  ArrowLeft,
  Upload,
  FileText,
  AlertCircle,
  CheckCircle,
  Loader2,
} from "lucide-react";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import RegionsService from "@/hooks/services/useRegions";
import PeopleService from "@/hooks/services/usePeople";
import EventsService from "@/hooks/services/useEvents";
import AuditLogsService from "@/hooks/services/useAuditLogs";

interface ImportError {
  row: number;
  field: string;
  message: string;
}

interface ImportResult {
  success: number;
  errors: ImportError[];
  skipped: number;
  skippedRows: { row: number; reason: string }[];
  importedRows: { row: number; name: string }[];
}

const Import = () => {
  const { user } = useAuth();
  const { isSuperAdmin, isRegionAdmin } = useUserRole();
  const navigate = useNavigate();
  const { toast } = useToast();

  const [file, setFile] = useState<File | null>(null);
  const [importType, setImportType] = useState<"people" | "events">("people");
  const [csvData, setCsvData] = useState<any[]>([]);
  const [headers, setHeaders] = useState<string[]>([]);
  const [loading, setLoading] = useState(false);
  const [preview, setPreview] = useState(false);
  const [result, setResult] = useState<ImportResult | null>(null);
  const [showErrors, setShowErrors] = useState(false);
  const [showSkipped, setShowSkipped] = useState(false);
  const [showImported, setShowImported] = useState(false);

  const { data: regions = [] } = RegionsService.useRegions();
  const createPerson = PeopleService.useCreatePerson();
  const createEvent = EventsService.useCreateEvent();
  const createAuditLog = AuditLogsService.useCreateAuditLog();

  if (!isSuperAdmin && !isRegionAdmin) {
    return (
      <div className="flex min-h-screen items-center justify-center">
        <Card>
          <CardHeader>
            <CardTitle>Access Denied</CardTitle>
            <CardDescription>Only admins can import data</CardDescription>
          </CardHeader>
        </Card>
      </div>
    );
  }

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const selectedFile = e.target.files?.[0];
    if (selectedFile && selectedFile.type === "text/csv") {
      setFile(selectedFile);
      parseCSV(selectedFile);
    } else {
      toast({
        title: "Invalid file",
        description: "Please upload a CSV file",
        variant: "destructive",
      });
    }
  };

  const parseCsvLine = (line: string): string[] => {
    const values: string[] = [];
    let currentValue = "";
    let insideQuotes = false;

    for (let i = 0; i < line.length; i++) {
      const char = line[i];
      const nextChar = line[i + 1];

      if (char === '"') {
        if (insideQuotes && nextChar === '"') {
          currentValue += '"';
          i++;
        } else {
          insideQuotes = !insideQuotes;
        }
      } else if (char === "," && !insideQuotes) {
        values.push(currentValue.trim());
        currentValue = "";
      } else {
        currentValue += char;
      }
    }
    values.push(currentValue.trim());
    return values;
  };

  const parseCSV = (file: File) => {
    const reader = new FileReader();
    reader.onload = (e) => {
      const text = e.target?.result as string;
      const lines = text.split("\n").filter((line) => line.trim());
      if (lines.length === 0) return;

      const headers = parseCsvLine(lines[0]).map((h) =>
        h.replace(/^"|"$/g, "").trim()
      );
      setHeaders(headers);

      // Validate required columns
      if (importType === "people" && !headers.includes("Name")) {
        toast({
          title: "Invalid CSV for People Import",
          description: "CSV must contain a 'Name' column",
          variant: "destructive",
        });
        setFile(null);
        return;
      }
      if (
        importType === "events" &&
        (!headers.includes("Name") || !headers.includes("Year"))
      ) {
        toast({
          title: "Invalid CSV for Events Import",
          description: "CSV must contain 'Name' and 'Year' columns",
          variant: "destructive",
        });
        setFile(null);
        return;
      }

      const data = lines.slice(1).map((line, index) => {
        const values = parseCsvLine(line).map((v) =>
          v.replace(/^"|"$/g, "").trim()
        );
        const row: any = { _rowNumber: index + 2 };
        headers.forEach((header, i) => {
          row[header] = values[i] || null;
        });
        return row;
      });

      setCsvData(data);
      setPreview(true);
    };
    reader.readAsText(file);
  };

  const mapContactToPerson = (row: any, defaultRegionId?: string) => ({
    name: row.Name,
    email: row["E-mail"] || row["E-Mail 2"] || null,
    region_id: defaultRegionId || null,
    phone: row.Phone || null,
  });

  const mapEventRow = (row: any, defaultRegionId?: string) => ({
    name: row.Name || "Untitled Event",
    type: (row.Type || "other").toLowerCase(),
    year: parseInt(row.Year) || new Date().getFullYear(),
    address: row.Address || null,
    region_id: defaultRegionId || null,
    official_burn: row["Official Burn"] === "YES",
    created_by_user_id: user?.id,
  });

  const handleImport = async () => {
    if (!csvData.length) return;
    setLoading(true);

    const errors: ImportError[] = [];
    const skippedRows: { row: number; reason: string }[] = [];
    const importedRows: { row: number; name: string }[] = [];
    let successCount = 0;
    let skippedCount = 0;

    try {
      const defaultRegionId = regions?.[0]?.id || null;

      if (importType === "people") {
        for (const row of csvData) {
          try {
            const person = mapContactToPerson(row, defaultRegionId);
            if (!person.name) {
              skippedCount++;
              skippedRows.push({ row: row._rowNumber, reason: "Missing name" });
              continue;
            }

            await createPerson.mutateAsync(person);
            successCount++;
            importedRows.push({ row: row._rowNumber, name: person.name });
          } catch (e: any) {
            errors.push({
              row: row._rowNumber,
              field: "general",
              message: e.message,
            });
          }
        }

        await createAuditLog.mutateAsync({
          userId: user?.id,
          action: "import_people_csv",
          timestamp: new Date().toISOString(),
        });
      } else {
        for (const row of csvData) {
          try {
            const event = mapEventRow(row, defaultRegionId);
            if (!event.name) {
              skippedCount++;
              skippedRows.push({ row: row._rowNumber, reason: "Missing name" });
              continue;
            }

            await createEvent.mutateAsync(event);
            successCount++;
            importedRows.push({ row: row._rowNumber, name: event.name });
          } catch (e: any) {
            errors.push({
              row: row._rowNumber,
              field: "general",
              message: e.message,
            });
          }
        }

        await createAuditLog.mutateAsync({
          userId: user?.id,
          action: "import_events_csv",
          timestamp: new Date().toISOString(),
        });
      }

      setResult({
        success: successCount,
        errors,
        skipped: skippedCount,
        skippedRows,
        importedRows,
      });
      toast({
        title: "Import complete",
        description: `Imported ${successCount} records.`,
      });
    } catch (error: any) {
      toast({
        title: "Import failed",
        description: error.message,
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div
      className="min-h-screen"
      style={{ background: "var(--gradient-subtle)" }}
    >
      <header className="border-b bg-card/50 backdrop-blur-sm sticky top-0 z-50">
        <div className="container mx-auto flex h-16 items-center justify-between px-4">
          <Button variant="ghost" size="sm" onClick={() => navigate("/")}>
            <ArrowLeft className="h-4 w-4 mr-2" />
            Back
          </Button>
          <div className="flex items-center gap-2">
            <Upload className="h-6 w-6 text-primary" />
            <h1 className="text-xl font-bold">CSV Import</h1>
          </div>
        </div>
      </header>

      <main className="container mx-auto p-6 max-w-4xl">
        {!result ? (
          <Card>
            <CardHeader>
              <CardTitle>Import Data from CSV</CardTitle>
              <CardDescription>
                Upload CSV files to import people or events.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              <div className="space-y-2">
                <Label>Import Type</Label>
                <Select
                  value={importType}
                  onValueChange={(v: any) => setImportType(v)}
                >
                  <SelectTrigger className="bg-background">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent className="bg-popover z-50">
                    <SelectItem value="people">People (Contacts)</SelectItem>
                    <SelectItem value="events">Events</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-2">
                <Label>CSV File</Label>
                <Input type="file" accept=".csv" onChange={handleFileChange} />
              </div>

              {preview && csvData.length > 0 && (
                <>
                  <Alert>
                    <FileText className="h-4 w-4" />
                    <AlertTitle>Preview</AlertTitle>
                    <AlertDescription>
                      Found {csvData.length} rows. Review before importing.
                    </AlertDescription>
                  </Alert>

                  <div className="rounded-lg border overflow-auto max-h-96">
                    <Table>
                      <TableHeader>
                        <TableRow>
                          <TableHead className="w-12">#</TableHead>
                          {headers.slice(0, 6).map((h) => (
                            <TableHead key={h}>{h}</TableHead>
                          ))}
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {csvData.slice(0, 5).map((row, i) => (
                          <TableRow key={i}>
                            <TableCell>{row._rowNumber}</TableCell>
                            {headers.slice(0, 6).map((h) => (
                              <TableCell key={h}>{row[h] || "-"}</TableCell>
                            ))}
                          </TableRow>
                        ))}
                      </TableBody>
                    </Table>
                  </div>

                  <div className="flex gap-3">
                    <Button
                      onClick={handleImport}
                      disabled={loading}
                      className="flex-1"
                    >
                      {loading && (
                        <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                      )}
                      Import {csvData.length} {importType}
                    </Button>
                    <Button variant="outline" onClick={() => setPreview(false)}>
                      Cancel
                    </Button>
                  </div>
                </>
              )}
            </CardContent>
          </Card>
        ) : (
          // Import Results
          <Card>
            <CardHeader>
              <CardTitle>Import Results</CardTitle>
              <CardDescription>Summary of import operation</CardDescription>
            </CardHeader>
            <CardContent>
              <p>Successfully imported {result.success} items.</p>
            </CardContent>
          </Card>
        )}
      </main>
    </div>
  );
};

export default Import;
