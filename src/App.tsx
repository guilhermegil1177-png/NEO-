// Neo AI v2 — Sistema Operativo Pessoal
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Route, Routes, Navigate } from "react-router-dom";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import { AuthProvider, useAuth } from "@/hooks/useAuth";
import { AppShell } from "@/components/neo/AppShell";
import { Mirror } from "@/components/neo/Mirror";
import { CommandCenter } from "@/components/neo/command/CommandCenter";
import Login from "./pages/Login";
import Jarvis from "./pages/Jarvis";
import Enxame from "./pages/Enxame";
import Cognicao from "./pages/Cognicao";
import NotFound from "./pages/NotFound";

const queryClient = new QueryClient();

function ProtectedShell({ children }: { children: React.ReactNode }) {
  const { user, loading } = useAuth();
  if (loading) {
    return (
      <div className="min-h-[100dvh] flex items-center justify-center bg-background" data-farda="neo">
        <div className="neo-mono text-xs uppercase tracking-[0.4em] text-primary glow-text animate-pulse">
          BOOTING NEOCORE...
        </div>
      </div>
    );
  }
  if (!user) return <Navigate to="/login" replace />;
  return <AppShell>{children}</AppShell>;
}

const App = () => (
  <QueryClientProvider client={queryClient}>
    <TooltipProvider>
      <Toaster />
      <Sonner />
      <BrowserRouter>
        <AuthProvider>
          <Routes>
            <Route path="/login" element={<Login />} />
            <Route path="/m/:bot_id" element={<Mirror />} />
            <Route
              path="/"
              element={
                <ProtectedShell>
                  <CommandCenter />
                </ProtectedShell>
              }
            />
            <Route
              path="/jarvis"
              element={
                <ProtectedShell>
                  <Jarvis />
                </ProtectedShell>
              }
            />
            <Route
              path="/enxame"
              element={
                <ProtectedShell>
                  <Enxame />
                </ProtectedShell>
              }
            />
            <Route
              path="/cognicao"
              element={
                <ProtectedShell>
                  <Cognicao />
                </ProtectedShell>
              }
            />
            <Route path="*" element={<NotFound />} />
          </Routes>
        </AuthProvider>
      </BrowserRouter>
    </TooltipProvider>
  </QueryClientProvider>
);

export default App;
