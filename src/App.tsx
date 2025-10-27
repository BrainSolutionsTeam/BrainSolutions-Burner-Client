import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Routes, Route } from "react-router-dom";
import { AuthProvider } from "@/hooks/useAuth";
import Index from "./pages/Index";
import Auth from "./pages/Auth";
import People from "./pages/People";
import PersonDetail from "./pages/PersonDetail";
import PeopleMap from "./pages/PeopleMap";
import Events from "./pages/Events";
import EventDetail from "./pages/EventDetail";
import EventsMap from "./pages/EventsMap";
import Import from "./pages/Import";
import AuditLogs from "./pages/AuditLogs";
import AdminLookups from "./pages/AdminLookups";
import NotFound from "./pages/NotFound";

const queryClient = new QueryClient();

const App = () => (
  <QueryClientProvider client={queryClient}>
    <TooltipProvider>
      <Toaster />
      <Sonner />
      <BrowserRouter>
        <AuthProvider>
          <Routes>
            <Route path="/" element={<Index />} />
            <Route path="/auth" element={<Auth />} />
          <Route path="/people" element={<People />} />
          <Route path="/people/map" element={<PeopleMap />} />
          <Route path="/people/:id" element={<PersonDetail />} />
          <Route path="/events" element={<Events />} />
          <Route path="/events/map" element={<EventsMap />} />
          <Route path="/events/:id" element={<EventDetail />} />
          <Route path="/import" element={<Import />} />
          <Route path="/audit-logs" element={<AuditLogs />} />
          <Route path="/admin/lookups" element={<AdminLookups />} />
            {/* ADD ALL CUSTOM ROUTES ABOVE THE CATCH-ALL "*" ROUTE */}
            <Route path="*" element={<NotFound />} />
          </Routes>
        </AuthProvider>
      </BrowserRouter>
    </TooltipProvider>
  </QueryClientProvider>
);

export default App;
