import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import { useUserRole } from "@/hooks/useUserRole";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useToast } from "@/hooks/use-toast";
import { ArrowLeft, Upload, FileText, AlertCircle, CheckCircle, Loader2 } from "lucide-react";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";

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
    let currentValue = '';
    let insideQuotes = false;
    
    for (let i = 0; i < line.length; i++) {
      const char = line[i];
      const nextChar = line[i + 1];
      
      if (char === '"') {
        if (insideQuotes && nextChar === '"') {
          // Escaped quote
          currentValue += '"';
          i++; // Skip next quote
        } else {
          // Toggle quote state
          insideQuotes = !insideQuotes;
        }
      } else if (char === ',' && !insideQuotes) {
        // End of field
        values.push(currentValue.trim());
        currentValue = '';
      } else {
        currentValue += char;
      }
    }
    
    // Push the last value
    values.push(currentValue.trim());
    return values;
  };

  const parseCSV = (file: File) => {
    const reader = new FileReader();
    reader.onload = (e) => {
      const text = e.target?.result as string;
      const lines = text.split("\n").filter((line) => line.trim());
      
      if (lines.length === 0) return;

      const headers = parseCsvLine(lines[0]).map((h) => h.replace(/^"|"$/g, '').trim());
      setHeaders(headers);

      // Validate required columns based on import type
      if (importType === "people") {
        const hasName = headers.includes("Name");
        if (!hasName) {
          toast({
            title: "Invalid CSV for People Import",
            description: "CSV must contain a 'Name' column",
            variant: "destructive",
          });
          setFile(null);
          return;
        }
      } else if (importType === "events") {
        const hasName = headers.includes("Name");
        const hasYear = headers.includes("Year");
        if (!hasName || !hasYear) {
          toast({
            title: "Invalid CSV for Events Import",
            description: "CSV must contain 'Name' and 'Year' columns",
            variant: "destructive",
          });
          setFile(null);
          return;
        }
      }

      const data = lines.slice(1).map((line, index) => {
        const values = parseCsvLine(line).map((v) => v.replace(/^"|"$/g, '').trim());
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

  const mapContactToPerson = (row: any, defaultRegionId?: string) => {
    // Split name into first/last
    const nameParts = (row.Name || "").split(" ");
    const firstName = nameParts[0] || null;
    const lastName = nameParts.slice(1).join(" ") || null;

    // Parse languages
    const languages = row.Languages
      ? row.Languages.split(",").map((l: string) => l.trim()).filter(Boolean)
      : [];

    // Parse birthday
    let birthday = null;
    if (row.Birthday) {
      try {
        const parts = row.Birthday.split("-");
        if (parts.length === 3) {
          birthday = `${parts[2]}-${parts[1].padStart(2, "0")}-${parts[0].padStart(2, "0")}`;
        }
      } catch (e) {
        console.error("Error parsing birthday:", e);
      }
    }

    return {
      first_name: firstName,
      last_name: lastName,
      display_name: row.Name || null,
      burner_name: row["Playa name"] || null,
      email: row["E-mail"] || row["E-Mail 2"] || null,
      phone: row.Phone && row.Phone !== "+" ? row.Phone : null,
      nationality: row.Nationality || null,
      country: row.Address ? row.Address.split(",").pop()?.trim() : null,
      city: row.Address ? row.Address.split(",")[0]?.trim() : null,
      address: row.Address || null,
      languages,
      preferred_language: row["Preferred language"] || "en",
      birthday,
      gender: row.Gender || null,
      gender_pronouns: row["Gender Pronouns"] || null,
      instagram: row.Instagram || null,
      facebook_url: row["Facebook URL"] || null,
      discord: row.Discord === "YES" ? row["Discord Name"] : null,
      discord_name: row["Discord Name"] || null,
      visibility_level: "members" as const,
      consent_email_contact: row.Newsletter === "YES",
      consent_map_visibility: true,
      owner_user_id: user?.id,
      region_id: defaultRegionId || null,
    };
  };

  const mapEventRow = (row: any, defaultRegionId?: string) => {
    // Normalize type
    let type: "burn" | "burner_cafe" | "workshop" | "els" | "meetup" | "other" = "other";
    const typeStr = (row.Type || "").toLowerCase();
    if (typeStr.includes("burn")) type = "burn";
    else if (typeStr.includes("café") || typeStr.includes("cafe")) type = "burner_cafe";
    else if (typeStr.includes("workshop")) type = "workshop";

    // Parse dates
    let startDate = null;
    let endDate = null;
    
    if (row["Start Date"]) {
      try {
        const parts = row["Start Date"].split("-");
        if (parts.length === 3) {
          startDate = `${row.Year || "2025"}-${parts[1].padStart(2, "0")}-${parts[0].padStart(2, "0")}`;
        }
      } catch (e) {
        console.error("Error parsing start date:", e);
      }
    }

    if (row["End Date"]) {
      try {
        const parts = row["End Date"].split("-");
        if (parts.length === 3) {
          endDate = `${row.Year || "2025"}-${parts[1].padStart(2, "0")}-${parts[0].padStart(2, "0")}`;
        }
      } catch (e) {
        console.error("Error parsing end date:", e);
      }
    }

    return {
      name: row.Name || "Untitled Event",
      type,
      year: parseInt(row.Year) || new Date().getFullYear(),
      start_date: startDate,
      end_date: endDate,
      country: row.Address ? row.Address.split(",").pop()?.trim() : null,
      city: row.Address ? row.Address.split(",")[0]?.trim() : null,
      address: row.Address || null,
      official_burn: row["Official Burn"] === "YES",
      status: (parseInt(row.Year) < new Date().getFullYear() ? "past" : "planned") as "past" | "planned",
      region_id: defaultRegionId || null,
      created_by_user_id: user?.id,
    };
  };

  const handleImport = async () => {
    if (!csvData.length) return;

    setLoading(true);
    const errors: ImportError[] = [];
    const skippedRows: { row: number; reason: string }[] = [];
    const importedRows: { row: number; name: string }[] = [];
    let successCount = 0;
    let skippedCount = 0;

    try {
      // Get default region (first one for simplicity)
      const { data: regions } = await supabase.from("regions").select("id").limit(1);
      const defaultRegionId = regions?.[0]?.id;

      if (importType === "people") {
        for (const row of csvData) {
          try {
            const person = mapContactToPerson(row, defaultRegionId);
            
            // Skip if no name
            if (!person.display_name) {
              skippedCount++;
              skippedRows.push({ row: row._rowNumber, reason: "Missing name" });
              continue;
            }

            // Check for duplicates by email
            if (person.email) {
              const { data: existingByEmail } = await supabase
                .from("people")
                .select("id")
                .eq("email", person.email);
              
              if (existingByEmail && existingByEmail.length > 0) {
                skippedCount++;
                skippedRows.push({ row: row._rowNumber, reason: `Duplicate email: ${person.email}` });
                continue;
              }
            }
            
            // Check by first_name + last_name combination (including when last_name is empty/null)
            if (person.first_name) {
              let query = supabase
                .from("people")
                .select("id")
                .eq("first_name", person.first_name);
              
              // Check last_name - handle null/empty
              if (person.last_name) {
                query = query.eq("last_name", person.last_name);
              } else {
                // Check for null or empty last_name
                query = query.or("last_name.is.null,last_name.eq.");
              }
              
              const { data: existingByName } = await query;
              
              if (existingByName && existingByName.length > 0) {
                skippedCount++;
                const nameDisplay = person.last_name 
                  ? `${person.first_name} ${person.last_name}` 
                  : person.first_name;
                skippedRows.push({ row: row._rowNumber, reason: `Duplicate name: ${nameDisplay}` });
                continue;
              }
            }

            const { error } = await supabase.from("people").insert([person]);

            if (error) {
              errors.push({
                row: row._rowNumber,
                field: "general",
                message: error.message,
              });
            } else {
              successCount++;
              importedRows.push({
                row: row._rowNumber,
                name: person.display_name || `${person.first_name} ${person.last_name}`.trim(),
              });
            }
          } catch (e: any) {
            errors.push({
              row: row._rowNumber,
              field: "general",
              message: e.message,
            });
          }
        }

        // Log audit
        await supabase.from("audit_log").insert({
          actor_user_id: user?.id,
          actor_role: isSuperAdmin ? "super_admin" : "region_admin",
          action: "import_people_csv",
          target_table: "people",
          diff_json: { total: csvData.length, success: successCount, errors: errors.length },
        });
      } else {
        // Events import
        for (const row of csvData) {
          try {
            const event = mapEventRow(row, defaultRegionId);

            // Check for duplicate event by name
            const { data: existingEvent } = await supabase
              .from("events")
              .select("id")
              .eq("name", event.name)
              .eq("year", event.year);

            if (existingEvent && existingEvent.length > 0) {
              skippedCount++;
              skippedRows.push({ row: row._rowNumber, reason: `Duplicate event: ${event.name} (${event.year})` });
              continue;
            }

            const { error } = await supabase.from("events").insert([event]);

            if (error) {
              errors.push({
                row: row._rowNumber,
                field: "general",
                message: error.message,
              });
            } else {
              successCount++;
              importedRows.push({
                row: row._rowNumber,
                name: event.name,
              });
            }
          } catch (e: any) {
            errors.push({
              row: row._rowNumber,
              field: "general",
              message: e.message,
            });
          }
        }

        // Log audit
        await supabase.from("audit_log").insert({
          actor_user_id: user?.id,
          actor_role: isSuperAdmin ? "super_admin" : "region_admin",
          action: "import_events_csv",
          target_table: "events",
          diff_json: { total: csvData.length, success: successCount, errors: errors.length },
        });
      }

      setResult({ success: successCount, errors, skipped: skippedCount, skippedRows, importedRows });
      
      toast({
        title: "Import complete",
        description: `Successfully imported ${successCount} records`,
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
    <div className="min-h-screen" style={{ background: "var(--gradient-subtle)" }}>
      <header className="border-b bg-card/50 backdrop-blur-sm sticky top-0 z-50">
        <div className="container mx-auto flex h-16 items-center justify-between px-4">
          <div className="flex items-center gap-4">
            <Button variant="ghost" size="sm" onClick={() => navigate("/")}>
              <ArrowLeft className="h-4 w-4 mr-2" />
              Back
            </Button>
            <div className="flex items-center gap-2">
              <Upload className="h-6 w-6 text-primary" />
              <h1 className="text-xl font-bold">CSV Import</h1>
            </div>
          </div>
        </div>
      </header>

      <main className="container mx-auto p-6 max-w-4xl">
        {!result ? (
          <Card>
            <CardHeader>
              <CardTitle>Import Data from CSV</CardTitle>
              <CardDescription>
                Upload CSV files to import people or events into the system
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              <div className="space-y-2">
                <Label>Import Type</Label>
                <Select value={importType} onValueChange={(v: any) => setImportType(v)}>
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
                <p className="text-xs text-muted-foreground">
                  {importType === "people"
                    ? "Expected columns: Name, Address, Playa name, Nationality, Languages, E-mail, etc."
                    : "Expected columns: Name, Start Date, End Date, Year, Address, Type, Official Burn"}
                </p>
              </div>

              {preview && csvData.length > 0 && (
                <>
                  <Alert>
                    <FileText className="h-4 w-4" />
                    <AlertTitle>Preview</AlertTitle>
                    <AlertDescription>
                      Found {csvData.length} rows. Review the first few entries below.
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
                            <TableCell className="font-mono text-xs">{row._rowNumber}</TableCell>
                            {headers.slice(0, 6).map((h) => (
                              <TableCell key={h} className="text-xs">
                                {row[h] || "-"}
                              </TableCell>
                            ))}
                          </TableRow>
                        ))}
                      </TableBody>
                    </Table>
                  </div>

                  <div className="flex gap-3">
                    <Button onClick={handleImport} disabled={loading} className="flex-1">
                      {loading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                      Import {csvData.length} {importType === "people" ? "People" : "Events"}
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
          <Card>
            <CardHeader>
              <CardTitle>Import Results</CardTitle>
              <CardDescription>Summary of the import operation</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid gap-4 md:grid-cols-3">
                <Card 
                  className={result.success > 0 ? "cursor-pointer hover:bg-accent/50 transition-colors" : ""}
                  onClick={() => result.success > 0 && setShowImported(!showImported)}
                >
                  <CardContent className="pt-6">
                    <div className="flex items-center gap-2">
                      <CheckCircle className="h-5 w-5 text-green-500" />
                      <div>
                        <p className="text-2xl font-bold">{result.success}</p>
                        <p className="text-sm text-muted-foreground">Imported</p>
                      </div>
                    </div>
                  </CardContent>
                </Card>

                <Card 
                  className={result.errors.length > 0 ? "cursor-pointer hover:bg-accent/50 transition-colors" : ""}
                  onClick={() => result.errors.length > 0 && setShowErrors(!showErrors)}
                >
                  <CardContent className="pt-6">
                    <div className="flex items-center gap-2">
                      <AlertCircle className="h-5 w-5 text-red-500" />
                      <div>
                        <p className="text-2xl font-bold">{result.errors.length}</p>
                        <p className="text-sm text-muted-foreground">Errors</p>
                      </div>
                    </div>
                  </CardContent>
                </Card>

                <Card 
                  className={result.skipped > 0 ? "cursor-pointer hover:bg-accent/50 transition-colors" : ""}
                  onClick={() => result.skipped > 0 && setShowSkipped(!showSkipped)}
                >
                  <CardContent className="pt-6">
                    <div className="flex items-center gap-2">
                      <FileText className="h-5 w-5 text-yellow-500" />
                      <div>
                        <p className="text-2xl font-bold">{result.skipped}</p>
                        <p className="text-sm text-muted-foreground">Skipped</p>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              </div>

              {showImported && result.success > 0 && (
                <Alert className="border-green-500 bg-green-50 dark:bg-green-950">
                  <CheckCircle className="h-4 w-4 text-green-600" />
                  <AlertTitle>Successfully Imported</AlertTitle>
                  <AlertDescription>
                    <div className="mt-2 max-h-48 overflow-auto">
                      {result.importedRows.map((item, i) => (
                        <div key={i} className="text-xs font-mono mb-1">
                          Row {item.row}: {item.name}
                        </div>
                      ))}
                    </div>
                  </AlertDescription>
                </Alert>
              )}

              {showErrors && result.errors.length > 0 && (
                <Alert variant="destructive">
                  <AlertCircle className="h-4 w-4" />
                  <AlertTitle>Errors Occurred</AlertTitle>
                  <AlertDescription>
                    <div className="mt-2 max-h-48 overflow-auto">
                      {result.errors.map((err, i) => (
                        <div key={i} className="text-xs font-mono mb-1">
                          Row {err.row}: {err.message}
                        </div>
                      ))}
                    </div>
                  </AlertDescription>
                </Alert>
              )}

              {showSkipped && result.skipped > 0 && (
                <Alert>
                  <FileText className="h-4 w-4" />
                  <AlertTitle>Skipped Rows</AlertTitle>
                  <AlertDescription>
                    <div className="mt-2 max-h-48 overflow-auto">
                      {result.skippedRows.map((skip, i) => (
                        <div key={i} className="text-xs font-mono mb-1">
                          Row {skip.row}: {skip.reason}
                        </div>
                      ))}
                    </div>
                  </AlertDescription>
                </Alert>
              )}

              <div className="flex gap-3">
                <Button onClick={() => navigate(importType === "people" ? "/people" : "/events")} className="flex-1">
                  View {importType === "people" ? "People" : "Events"}
                </Button>
                <Button
                  variant="outline"
                  onClick={() => {
                    setResult(null);
                    setPreview(false);
                    setFile(null);
                    setCsvData([]);
                  }}
                >
                  Import More
                </Button>
              </div>
            </CardContent>
          </Card>
        )}
      </main>
    </div>
  );
};

export default Import;