import { useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "@/hooks/useAuth";
import { useUserRole } from "@/hooks/useUserRole";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Loader2, LogOut, Users, Calendar, Settings } from "lucide-react";

const Index = () => {
  const { user, loading: authLoading, signOut } = useAuth();
  const { role, loading: roleLoading, isSuperAdmin, isRegionAdmin } = useUserRole();
  const navigate = useNavigate();

  useEffect(() => {
    if (!authLoading && !user) {
      navigate("/auth");
    }
  }, [user, authLoading, navigate]);

  if (authLoading || roleLoading) {
    return (
      <div className="flex min-h-screen items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  if (!user) {
    return null;
  }

  return (
    <div className="min-h-screen" style={{ background: "var(--gradient-subtle)" }}>
      <header className="border-b bg-card/50 backdrop-blur-sm">
        <div className="container mx-auto flex h-16 items-center justify-between px-4">
          <div className="flex items-center gap-2">
            <div className="h-8 w-8 rounded-full bg-gradient-to-br from-primary to-accent" />
            <h1 className="text-xl font-bold">Burner CRM</h1>
          </div>
          <div className="flex items-center gap-4">
            <div className="text-sm text-muted-foreground">
              {user.email}
              {role && (
                <span className="ml-2 rounded-full bg-primary/10 px-2 py-0.5 text-xs font-medium text-primary">
                  {role.replace("_", " ")}
                </span>
              )}
            </div>
            <Button variant="outline" size="sm" onClick={signOut}>
              <LogOut className="h-4 w-4 mr-2" />
              Sign Out
            </Button>
          </div>
        </div>
      </header>

      <main className="container mx-auto p-6">
        <div className="mb-8">
          <h2 className="text-3xl font-bold mb-2">
            Welcome back{user.email ? `, ${user.email.split('@')[0]}` : ''}!
          </h2>
          <p className="text-muted-foreground">
            {isSuperAdmin && "You have full system access across all regions."}
            {isRegionAdmin && "Manage people and events in your assigned regions."}
            {!isSuperAdmin && !isRegionAdmin && "Connect with your Burner community."}
          </p>
        </div>

        <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
          <Card className="hover:shadow-lg transition-all duration-300" style={{ boxShadow: "var(--shadow)" }}>
            <CardHeader>
              <Users className="h-10 w-10 mb-2 text-primary" />
              <CardTitle>People</CardTitle>
              <CardDescription>
                Browse and manage Burners in the community
              </CardDescription>
            </CardHeader>
            <CardContent>
              <Button className="w-full" onClick={() => navigate("/people")}>
                Browse People
              </Button>
            </CardContent>
          </Card>

          <Card className="hover:shadow-lg transition-all duration-300" style={{ boxShadow: "var(--shadow)" }}>
            <CardHeader>
              <Calendar className="h-10 w-10 mb-2 text-secondary" />
              <CardTitle>Events</CardTitle>
              <CardDescription>
                Discover burns, workshops, and meetups
              </CardDescription>
            </CardHeader>
            <CardContent>
              <Button className="w-full" variant="secondary" onClick={() => navigate("/events")}>
                Browse Events
              </Button>
            </CardContent>
          </Card>

        </div>

        {(isSuperAdmin || isRegionAdmin) && (
          <div className="mt-8">
            <h3 className="text-xl font-semibold mb-4">Admin Tools</h3>
            <div className="grid gap-4 md:grid-cols-3">
              <Card>
                <CardHeader>
                  <CardTitle className="text-lg">CSV Import</CardTitle>
                  <CardDescription>Import people and events from CSV files</CardDescription>
                </CardHeader>
                <CardContent>
                  <Button variant="outline" className="w-full" onClick={() => navigate("/import")}>
                    Import Data
                  </Button>
                </CardContent>
              </Card>

              <Card>
                <CardHeader>
                  <CardTitle className="text-lg">Audit Logs</CardTitle>
                  <CardDescription>View system activity and changes</CardDescription>
                </CardHeader>
                <CardContent>
                  <Button variant="outline" className="w-full" onClick={() => navigate("/audit-logs")}>
                    View Logs
                  </Button>
                </CardContent>
              </Card>

              <Card>
                <CardHeader>
                  <CardTitle className="text-lg">Dropdown Values</CardTitle>
                  <CardDescription>Manage event types, statuses, and genders</CardDescription>
                </CardHeader>
                <CardContent>
                  <Button variant="outline" className="w-full" onClick={() => navigate("/admin/lookups")}>
                    <Settings className="h-4 w-4 mr-2" />
                    Manage Values
                  </Button>
                </CardContent>
              </Card>
            </div>
          </div>
        )}
      </main>
    </div>
  );
};

export default Index;
